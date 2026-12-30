---
title: "A New Hire Every Day. In My Terminal."
date: 2026-12-30
author: "Hyeongkwan Lee"
draft: false
featured: false
image: "/images/mlx-new-hire.webp"
categories: ["Security Research", "Security Operations"]
tags: ["Mind", "Claude", "Herdr", "ML-X", "Multi-Agent Systems", "Knowledge Management", "Double-Loop Learning"]
description: "At breakfast I was wondering how to manage incident reports. By dinner I was deciding which attributes belonged on an IP address. It took me all day to see the connection."
---

Writing a handoff for Claude helped me figure out which parts of an investigation were in the report and which parts I was carrying around in my head.

In [I Gave Claude Some Security Work. Then I Needed an Org Chart.](https://windshock.github.io/en/post/2026-12-27-claude-multi-agent-security/), I wrote this about my terminals.

> I was reluctant to close any of them.

After a few hours together, I can tell Claude, “I think those guys are back,” and it usually knows who I mean. Open a fresh terminal and we have to start with who “those guys” are.

Handing work over to a new colleague feels much the same. Of course, we don't get several new hires a day on my team.

I do in my terminal.

[Anthropic compares this to shift work.](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) Imagine a team of engineers where everyone arrives for work with no memory of what happened on the previous shift.

I can skip the imagining.

[![New Claude hires arrive as an analyst connects an IP in a report to the ledger, incident and campaign records.](/images/mlx-new-hire.webp)](/images/mlx-new-hire.webp)

*The IP address, case identifiers and dates in the illustration are examples.*

## Could you get whoever was on the last shift?

In the last post I went as far as drawing an org chart so my Claude sessions could work together. Now I ask a question in Slack. The Claude session handling Slack uses Herdr to route the work to the session that has the relevant project open. Anything requiring my approval comes back through Slack.

I spend much less time copying things between terminals. I've also picked up a new habit.

> Write down why we decided to do it that way, too.

[OpenAI's engineering team](https://openai.com/index/harness-engineering/) wrote about architecture decisions everyone had agreed on in Slack. If an agent can't find that discussion, a colleague joining three months later is in much the same position. I try to keep the reasons for our decisions alongside the code.

I figured that would make it a little easier to close a terminal. Then I read the handoff notes. I had quite a few questions for whoever was on the last shift.

That was me.

## 7:30 a.m. What do we do with all these reports?

My first question in Slack this morning was about incident reports.

> These are going to pile up. How are we going to manage them?

We looked at a few incident response platforms. We considered keeping an incident register in Git and having a dashboard read it. Eventually I got a little closer to what was bothering me. As we polished reports for human readers, would the numbers in them lose their connection to the underlying records?

Take a sentence like this.

> Some of the IP addresses observed in this incident also appeared in the previous incident.

Easy enough to read. Suppose the person taking over from me puts the two reports side by side and asks me a question.

> So, are those guys back?

Which addresses did we see both times? Were they doing the same thing? Hang on, wasn't one of those addresses a proxy shared by a lot of people?

I had both reports in front of me and I was about to open the logs again.

I put the storage decision on hold. That afternoon I picked something that sounded simpler. Let's just pull out the IPs and share them.

## Show me a sample

[ML-X](https://github.com/windshock/logx-ml-anomaly-detection), the project I use to investigate unusual behavior in web access logs, keeps a ledger of addresses we've looked into. I wanted other analysts to have something to go on if they spotted the same address. Including the ones we'd cleared might spare someone a second investigation.

Could STIX, the threat intelligence exchange standard I mentioned in my last post, represent all the assessments we made? Claude said it could handle almost all of them. Soon we had code to generate a list for sharing.

> Show me a sample.

There was a vulnerability scanner on the list of benign automation. It was going from site to site looking for weak spots.

I pictured an analyst at another organization seeing that address on their screen.

“Oh, they've already checked it. It's fine.”

I did want to cut down on duplicate investigations. I had a slightly different approach in mind.

Fortunately, I was looking at a sample before it went out.

## When did we say this one was harmless?

I went back to the ledger. We'd labeled the scanner `generic_bot`. The question we'd been asking at the time went something like this.

> Did they pick us out, or were they trying every site they could find and happened to hit ours too?

If I'm trying to track down a group that singled us out, it's convenient to set an indiscriminate scanner aside. The analyst receiving the list has a different question.

> It's hitting us too. Can I leave it alone?

“We have no evidence they singled us out” and “They're looking for vulnerabilities” can both be true. Our export code took the answer to the first question and used it to answer the second.

I gave Claude a hard time about that.

> That's why I asked you right at the start whether the standard could represent everything we do.

Had I called the analyst, I probably would have told them both things. Wait a minute. **Had I put both in the record I handed to Claude?**

The record held the answer to the question I'd been investigating that day. I was the one who remembered what the question was.

## So Claude made a mess and Claude cleaned it up?

A fair bit of it, yes.

The code we wrote that day classified a record that said “attacks: 0” as malicious. It found the word “attacks.” Later it decided a Google Cloud address belonged to a mobile carrier.

The service was called **Mobile Web**.

Those errors came with the new code. What would we fix by throwing all of it away?

Before we'd even built the exporter, I asked for a count. We found 51 IPs from an earlier investigation that appeared in the report and nowhere in the ledger. Deleting the new code wouldn't put them back.

We also had the opposite problem. Some things were right there in the ledger and surprisingly hard to use.

## Haven't we been seeing this all along?

Different people can take turns using the same public IP. Even when we confirm an attack from that address today, we have a separate decision to make about blocking whoever uses it tomorrow. During investigations we'd often write “check before blocking” in the description.

I had reservations about asking the code that had just found “attacks” and “mobile” to go looking for “check before blocking.”

We decided to record separate answers for each address. What behavior did we see? What evidence did we have that someone singled us out? Could other people be sharing the connection? We borrowed the format of [MISP machine tags](https://www.misp-project.org/taxonomies.html) and defined the values we could give each answer.

Partway through converting the existing records, a message came in on Slack. Hundreds of addresses needed a closer look before anyone blocked them.

> Why is this coming up now? Haven't we been seeing this all along?

We had. I'd put the same warning in a report just days earlier. Back then I was reading them one at a time. Now I could count them.

Once I had a count, the next question was obvious.

**How many of those addresses have we already blocked?**

We pulled the actual block records. Of the addresses blocked that evening alone, more than half appeared to be shared. They'd been given the same long block period as dedicated servers. Under a rule I approved, we kept those blocks in place and brought the expiration dates forward.

Our assessment of the attacks stood. What changed was how long we were willing to deny access on the strength of something we'd seen that day.

My morning worry had already come true. Addresses that lived only in reports were missing from the list. For some that made it onto the list, we'd lost the reason behind the call.

## Didn't you say not a single line had changed?

This would be a nice place to brag about our new classification system.

We'd run a rehearsal before converting the existing records. Claude reported that the export hadn't changed by a single line. I gave my approval and we applied the conversion to all 1,151 entries. That's when we discovered that Mobile Web had become a mobile carrier.

We'd created separate fields because reading prose kept getting us in trouble. To populate those fields for the first time, we had to read the prose.

What exactly had stayed the same?

The addresses, apparently.

| IP address | Before | After |
|---|---|---|
| Address A | Blockable | Monitor only |
| Address B | Monitor only | Blockable |

That's a simplified example. Compare just the left column and you get a perfect match. When we compared the recommendations, 279 had changed.

We revised the conversion rules twice. Of the 70 recommendations that still differed, 67 moved from “blockable” to “monitor only.” These were **recommendations in a file for sharing**. Nobody lifted 70 blocks on a production device.

If I were on the receiving end, I'd open the other three first. Yesterday you told me to keep an eye on them. What's your evidence for telling me I can block them today?

The very column I'd check first as a reader was the one we'd skipped.

## 7:30 p.m. Back to the morning question

Here's that sentence again.

> Some of the IP addresses observed in this incident also appeared in the previous incident.

Suppose I can click “some” and get the list of overlapping addresses. By evening I was more interested in what should happen when I clicked one of those addresses.

Imagine the same address turned up in two incidents. Here's what I'd like to see.

| What we saw at that address | Previous incident | Current incident |
|---|---|---|
| When and where | Early Monday, Service A | Friday evening, Service B |
| Activity | Probed several vulnerable paths in sequence | Checked many gift links in quick succession |
| Evidence | Web request logs for A | Web request logs for B |

Say the first analyst wrote “scanner” against the IP. If the second analyst replaces it with “repeated gift link checks,” the first observation disappears. Keep both labels on the IP and it's hard to tell which behavior belongs to which incident.

**One address. Two observations.**

I'd like to register the address once and record each observation separately, with its time, service, incident and supporting logs. If we learned that the address belonged to a shared relay, I'd want to keep when and how we established that, too.

My colleague is still waiting for an answer.

> Right. So are those guys back?

I don't know yet. We know the addresses overlap. Whether we have enough evidence to group both incidents into a campaign is a separate judgment. Attributing both to the same people takes another explanation.

That means the judgment that two incidents belong to the same campaign deserves a record of its own. Which observations led us to connect them? What gave us pause? If we later find that thousands of people use that relay, I'd like to pull up the incidents we linked on the strength of that address.

We can withdraw the link and keep Monday's and Friday's requests intact. We can also explain why last week's report put them in the same campaign.

I could finally put my morning question into words.

**What are the smallest pieces of an investigation worth keeping separately, and what should each one link to?**

That's why I don't mind having spent a day normalizing IP attributes. Once I started asking what could change independently, it got easier to see what needed its own record.

With those links in place, our next report could pull the common addresses and observation times straight from the records. The analyst could explain why they believed the incidents were related. A successor who questioned that conclusion could follow the sentence back to the evidence available at the time.

ML-X already has incident and campaign documents. The ledger's `ref` can point to an incident document and `campaign` identifies a related group of activity. We also distinguish observations from competing hypotheses within a campaign. Today we defined the IP attributes that sit between those records and applied them to existing assessments. The next question is how far we can trace a decision to link two incidents, or to withdraw the link, back to individual observations.

I'd put off deciding where to keep the reports. Meanwhile I'd spent the day working out what we needed to keep to verify one sentence in one of them.

So tomorrow morning, when I ask the next new hire, “Are they back?”, how much could Claude actually tell me?

I made a 22-day replay of a fictional investigation. **Try changing the shared proxy finding on D21, then jump to D22.** The new hire has never seen a word of yesterday’s conversation. Can it explain why we hesitated to block that IP?

{{< mlx-replay >}}

The “In ML-X · Example” tab shows the rules ML-X uses today, with identifying details changed. Revisiting an old decision and having a fresh session retrace the evidence is what I’d like to try next.

## When did we agree to that?

I went looking for teams that had run into something similar. [Webflow's data team](https://webflow.com/blog/building-an-ai-native-data-and-insights-operating-system) knew from experience which tables were current and how to match customer IDs across systems. Once agents started doing analysis, the differences in how people handled those details mattered more. The team standardized definitions for seven core entities, including customers.

What did we standardize? For a start, we took another look at what we meant by “benign.”

Removing a scanner from the benign list takes seconds. If the next scanner lands there automatically, it's time to ask what qualifies as benign in the first place. That's where I see a connection to [double-loop learning](https://doi.org/10.1111/emre.12615) in organizational research.

The part that bothers me is that I have no memory of agreeing to “If they didn't single us out, we'll call them harmless.” Had anyone suggested it in a meeting, I'd have objected on the spot.

Our program was doing exactly that.

## Watching someone use my explanation

[A paper by Sarah Philipson published this month](https://doi.org/10.1016/j.chbah.2026.100399) explores what happens when we put part of what we know into a prompt and use the wording we get back to reconsider our own understanding. It's a theoretical paper. It can't tell me how much we learned today. It did give me a way to think about why one very short prompt helped so much.

> Show me a sample.

Had I asked Claude to explain the whole thing again, I suspect we'd have understood each other beautifully. The sample contained none of our conversation. For the first time I saw what the person at the other end would see.

[Anthropic's support team](https://fin.ai/customers/anthropic-transformation) reviews unanswered questions every week to find gaps in its documentation. I think we could use a second list. Questions the AI answered confidently and I accepted without a second thought.

Should we add another line to the instructions every time we miss something? [A study of AGENTS.md files in coding tasks](https://arxiv.org/abs/2602.11988) found that success rates tended to fall when context files were present, while inference costs rose by more than 20%. I don't know how that translates to security operations. I'd be wary of measuring our progress by the thickness of the handoff manual.

A new colleague might have exposed the same gap. The immediate reason we caught it was that we were about to send a list to another organization. Still, explaining myself to new terminals had given me plenty of practice thinking about who might have to act without the benefit of this conversation.

That evening I asked the Claude session handling Slack to line up my 49 messages and seven approval requests with the Git commits. I wanted a record of why we'd made those decisions, where we'd gone wrong and how we'd found out.

I thought that was a pretty decent handoff.

## Were you that worried?

I showed the write-up to ChatGPT.

It flagged three things to check. A shared connection was lowering our confidence that an attack had taken place. Code that couldn't read the ledger treated the failure like an address missing from the ledger. And how did we know whether last month's information about a connection still held today?

Great. Write up the instructions for the Claude session working on ML-X.

It kept typing.

Background, things to investigate, mandatory tests, before-and-after comparisons, approval boundaries, deliverables. Up came section eight.

I stopped reading and asked.

> Were you that worried? Is that why you made it so long?

ChatGPT said it had tried to prevent a repeat of each mistake Claude had made that day.

I scrolled back up. Some of those lines looked awfully familiar.

Compare more than the addresses. Don't overwrite a human analyst's assessment during a bulk conversion. Check the actual data before claiming the format covers everything.

We just wrote all this down.

That afternoon we'd copied 51 IPs out of a report and into the ledger. That evening we were copying the day's lessons into a new set of instructions in case the next person couldn't find them.

If I have to remember every lesson we learned today and type it all back into tomorrow's assignment…

**Who actually learned anything today?**

Here's one line from the shorter version ChatGPT came back with.

> Use today's mistakes and lessons to check these concerns against the code and production data. Fix the ones that hold up.

I don't know yet if that one line will do.

This time, I think I'll open a fresh terminal.

[![The investigation board survives the night. The engineer has gone gray. Claude cheerfully announces another first day. So who actually learned?](/images/mlx-who-learned.webp)](/images/mlx-who-learned.webp)
