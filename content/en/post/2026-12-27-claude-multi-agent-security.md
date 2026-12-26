---
title: "I Gave Claude Some Security Work. Then I Needed an Org Chart."
date: 2026-12-27
author: "Hyeongkwan Lee"
draft: false
featured: false
categories: ["Security Research", "Security Operations"]
tags: ["Mind", "Claude", "Herdr", "Multi-Agent Systems", "Anomaly Detection", "SARIF", "STIX"]
description: "I got tired of copying answers between Claude sessions. Connecting them forced me to decide who owns an investigation, who can approve a change, and who checks that it worked."
image: "/images/claude-security-agents-en.png"
---

As I handed more security work to Claude, I acquired a new job of my own. **I was telling one Claude what another Claude had just said.**

It started with access logs. One particular request kept showing up, and I wanted to know whether the application was supposed to make it that often. I copied the path into the next terminal, where another Claude session had the source code open.

> How many times does the app make this request when someone opens that screen once?

Then I took the answer back to the terminal with the logs.

> Okay, filter out the requests the screen makes automatically. How many are left?

So far, so good. Two copy-and-pastes. I could live with that.

## I kept opening terminals

The IP addresses kept changing, so I had a question for the Claude session working on [anonymous-vps](https://github.com/windshock/anonymous-vps). Did those addresses belong to the same relay network? If something looked suspicious in the code, I also wanted to ask the session that managed the vulnerability tracker whether we'd seen it before. We might even have fixed it already.

Each terminal had its own repository, its own documentation, and the context of the work we'd just done together. I was reluctant to close any of them. Meanwhile, I was getting busier.

The trip back was the annoying part. I'd get an answer like “That route never calls this function.” Which route? The one I'd pasted in ten minutes ago, or the other one we'd found halfway through reading the code?

Then it occurred to me.

**Wait. Why can't they just ask each other?**

## I drew the architecture. It looked oddly familiar.

I used Herdr to let Claude sessions working in separate terminals exchange questions and answers. For an investigation that begins with an alert, I can give the Security Operations Agent the assignment once. It asks the other agents for specific checks, compares their answers, and reports back.

Almost immediately I had a new set of questions. Who owns the investigation until it's closed? If two projects collect the same data, which one keeps doing it? When one agent reports “Fixed,” who checks?

I drew the systems along the bottom and put the people and agents exchanging requests and results above them.

[![Claude agents exchange requests through Herdr and connect observed web requests to source code, services and vulnerability records.](/images/claude-security-agents-en.png)](/images/claude-security-agents-en.png)

*Select the diagram to view it at full resolution.*

Cover the top half and you have a fairly familiar security architecture. Then I tried covering the bottom half. There were specialists, someone coordinating the investigation, and a person with the authority to approve a change.

Oh. **I'd drawn an org chart.**

This doesn't make the Security Operations Agent everyone's boss. It had the original question, so it made sense for it to follow that question through to an answer. When an investigation starts with a defect in the code, the Code Review Agent can just as easily turn around and ask, “Has anyone actually called this endpoint?”

## Who owns the IP lists?

Both the IP intelligence project and the monitoring project were downloading public lists of privacy relay addresses. Both collectors worked. But if they ran at different times or applied slightly different classification rules, whose answer would I trust?

I gave the IP Intelligence Agent responsibility for collecting the lists and checking their sources. The monitoring system now consumes that output. There was a small catch. An address can appear on more than one provider's list. If I passed along a single label, I'd be throwing away information the next investigator might need.

So the shared data records **which source lists contain each address**. The monitoring side had a job of its own. Run the analysis on the same input using both the old collector and the new shared data, then compare the results. Once the results matched, we removed the duplicate collector.

Now I had two cleanly separated responsibilities. One agent could tell me where an address had appeared. Another could investigate what someone had done from it.

## Two successful responses. Did we pay twice?

Let's use a fictional rewards service called StarPoints. The services, numbers, and outcomes in the following examples are invented.

Two requests to award points for the same event entry arrive almost simultaneously. The web server records both as successful.

If that's all the Security Operations Agent brings me, I'm going to hold off. The first request might have credited the account and the second might simply have returned the original result. Two successes, one payment.

Time to ask the StarPoints Code Review Agent. But here's what the two agents see.

| Where they look | How the same operation appears |
|---|---|
| Web access log | `POST /events/827/rewards` |
| Server route definition | `POST /events/{event}/rewards` |
| Code that awards the points | `RewardService.grant()` |

Searching the code for 827 won't get you to the function. Searching the access logs for the function name won't get you very far either.

We start with **the service that received the request, the HTTP method, and the path**. Once we've checked the route definition, we know that 827 occupies the event ID slot. We can group requests for other event IDs under the same endpoint and link it to the source location and the finding in the vulnerability tracker.

That's where the two standards in the diagram come in. The monitoring side uses **STIX**, a threat intelligence format, to describe relationships between attack activity and its targets. The code review side uses **SARIF**, a format for analysis results, to record what it found and where. We still had to establish which code actually handled the observed request.

And we still haven't answered the original question. **Did the customer get paid twice?**

In this example, the ledger contains two credits for one entry. The Code Review Agent also reproduces the defect in a test environment. Now there's a concrete question for the human analyst.

> Can we pause rewards for this event while we deploy an urgent fix?

Blocking one IP address would leave the next customer free to trigger the same bug by tapping a button twice.

## Walk through the investigation

Select **03 Double credit** and press **Play** to follow the example on the diagram. The yellow numbers show the order of checks within each step. You can also jump straight to **Decide** and work backward to see what evidence supports the decision.

<iframe id="security-agents-en" title="Interactive security investigations with Claude agents in three fictional cases" src="/demos/claude-security-agents-en.html" loading="lazy" style="display:block;width:100%;height:1100px;border:0;border-radius:12px"></iframe>
<script>
(function () {
  const frame = document.getElementById('security-agents-en');
  if (!frame) return;
  frame.addEventListener('load', function () {
    const main = frame.contentDocument && frame.contentDocument.querySelector('main');
    if (!main) return;
    function fit() { frame.style.height = Math.ceil(main.getBoundingClientRect().height + 4) + 'px'; }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(main);
  });
})();
</script>

[Open the simulation in a larger window](/demos/claude-security-agents-en.html)

The walkthrough plays scripted examples in your browser. It doesn't read live logs, call Claude, block traffic, or deploy code.

Try switching between the other two cases and selecting **Decide** in each. Both involve privacy relays.

- **GiftMarket.** One session opened 180 different gift links in two minutes. Of those, 165 were invalid. The code review found no feature that would preload links in bulk. The proposed response was a ten-minute limit on gift lookups for that session alone.
- **StarPoints.** Six IP addresses appeared in five minutes. How many times did the customer actually check their balance? Twice. After a day with no further signs of abuse, the team closed the alert.

The IP Intelligence Agent brought back much the same answer in both cases. One led to a proposed restriction. The other ended with no intervention. That's why the agent that maintains the address lists doesn't get to decide whom to block.

## What should land in my Slack inbox?

Imagine getting this message.

> Block 12 suspicious IP addresses?

Two buttons would do it. Approve or reject. Unfortunately, to press either one I'd have to open the logs and start the investigation all over again.

Here's what I'd like the Communications Agent to bring me for GiftMarket.

> One session checked 180 gift links in two minutes. Of those, 165 were invalid. The 12 IP addresses belong to relays shared by other customers.
>
> May we limit gift lookups for this session for ten minutes? After the limit expires, we'll check whether the burst returned and whether other customers could still open their gifts at the usual rate.

Now I can ask a more useful question. “If one of those links is a real gift sent to this customer, will they still be able to open it?”

That goes back to the Code Review Agent. Approval can wait. Permission to investigate doesn't include permission to change production.

## How far have I actually got?

I've used the agents to split up work and collect the results. I've retired a duplicate data collector and had the monitoring and code review projects use the same rules to identify endpoints. I can request approval through Slack and record the approval ID alongside the deployed commit.

I still have to piece records together to trace an alert all the way through approval, execution, and verification. That's why the bottom of the diagram labels that connection *Proposed*.

Take StarPoints. Even if the patched code passes every test, there's a question left.

**Who's going to find and reconcile the rewards we already paid twice?**

I started this because I was tired of copying and pasting between terminals. These days, when an agent says “Done,” I catch myself wondering who I put in charge of checking that the job is actually finished.

I thought the org chart might be a bit much. Then I got to the last box and realized I didn't know whose name to put in it.
