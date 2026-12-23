---
title: "We Blocked Overseas IPs. We Blocked Residential Proxies. The Attacks Kept Coming."
date: 2026-12-23
author: "HyeongKwan Lee"
draft: false
featured: false
categories: ["Security Research", "Network Security"]
tags: ["Residential Proxy", "Security Operations", "Bot Detection", "False Positives", "JA4"]
description: "Each block stopped some traffic. Similar requests kept turning up under new IPs and client names. A defender follows the trail from residential proxies to HTML validators and link previews."
translationKey: "2026-12-23-who-gets-blocked-next"
---

We blocked overseas IPs. Suspicious requests came in from addresses in Korea.

We blocked traffic that matched the tools we had identified. Requests that looked like ordinary browser traffic showed up across multiple addresses.

We restricted a network measurement service. Then the names of an HTML validator and a website speed test caught my eye in the logs.

We blocked known residential proxy exits. Similar requests continued from other addresses.

**How much of the internet were we going to have to block?**

In [my previous post](/en/post/2026-12-20-residential-proxy/), I looked at how a home internet connection can become someone else’s proxy exit. This is what happened after we found those exits and blocked them.

## The block worked. Why was I investigating the same thing again?

If I searched the logs for the IP we had just blocked, the investigation looked over. Requests from that address had stopped. If I pulled up the logs for the feature we were protecting, I saw a familiar request next to an IP I had never seen before.

That’s how Appendix D of my campaign report grew, one row at a time. I wrote down what we did on the left and what we still saw on the right. Every time I filled in the right-hand column, I had work for the next row.

| Step | What we did | What we observed afterward |
|---|---|---|
| 1 | Restricted access from outside Korea. | Suspicious requests continued through what appeared to be Korean home connections and cloud networks. |
| 2 | Blocked requests matching known tool signatures and detection rules. | Browser-like requests appeared across multiple IPs. |
| 3 | Restricted requests associated with one network measurement tool. | Other requests identified themselves as measurement services, HTML validators or performance testers. |
| 4 | Added reputation checks for residential proxies and shared exits. | Requests continued from other exits. A legitimate customer who inherited a blocked IP was also denied access. |
| 5 | Proposed restricting requests only when both the apparent intermediary and the requested operation warranted it. | Still a proposal at the time of the report. We had no results yet. |

I originally called the last column “How the attacker got around it.” I changed the heading for this post. **Showing that suspicious activity continued after a block takes different evidence from showing that one person switched tools after each block.**

Take the third row. A User-Agent string named an HTML validator. Did the validator actually send the request? Even if it did, who submitted that URL, and why? One log entry couldn’t tell me.

## How did an HTML validator end up in this investigation?

I understood how someone could rent a connection through a home network. But was I really going to put an HTML validator on a blocklist?

Suppose I check that a blog post loads overseas, validate its HTML, run a speed test and share it with a colleague in a chat. I opened the article once in my browser. How many visitors did my server see?

In the report I grouped these tools under **third-party URL fetchers**. You give a service a URL and it retrieves information from that address on your behalf. I use *relay abuse* for cases where someone deliberately misuses that capability to send requests to a target.

The person pasting a link into a chat may have no idea that a preview bot will visit the page. That distinction matters when deciding what to block.

The seven categories below illustrate how the tools work. Their inclusion here doesn’t establish that any particular service was abused in this campaign.

### 1. Network measurements — whose location is on the map?

![Globalping test type, target and measurement location fields](/images/post/who-gets-blocked-next/globalping.webp)

*Figure 1. [Globalping](https://globalping.io/) · Screenshot*

The target is the system being checked. The location is where the measurement runs. The form above shows a ping test. Look at the map in [Globalping’s HTTP example](https://blog.globalping.io/get-performance-metrics-website-or-app/). Each dot tells you where a probe ran the test. One person at a desk can account for checks from several places.

![HTTP, Ping and DNS buttons below a single address field](/images/post/who-gets-blocked-next/check-host.webp)

*Figure 2. [Check-Host](https://check-host.net/) · Mobile screenshot, cropped*

Check-Host puts HTTP and Ping under the same address field. If a site seems down and I try both, which check will I see in my web access log? The HTTP request can appear if it reaches the server. Ping generates no HTTP request.

That made me reconsider the word “domestic” in the first row. I might be able to place the machine that contacted us in Korea. I knew far less about where the person who requested the check was sitting.

### 2. Markup validation — same HTML, different logs

![Three validation options with the URI tab selected](/images/post/who-gets-blocked-next/w3c-validator.webp)

*Figure 3. [KLDP’s unofficial Korean translation of the W3C Markup Validator](https://validator.kldp.org/) · Mobile screenshot, cropped*

The Korean tabs read “URI,” “File Upload” and “Direct Input.” The first is selected. KLDP runs this instance separately from the [official W3C service](https://validator.w3.org/). Even if you recognize the software, the operator can be a different organization.

Give the validator a URL and it needs to retrieve the document. Give it a file or paste the source and it already has the HTML. The same developer can check the same document for the same error and leave very different traces on the original server.

### 3. SEO and speed tests — one click, how many requests?

![An SEO audit form listing robots.txt, sitemap.xml and Open Graph checks](/images/post/who-gets-blocked-next/seocheck.webp)

*Figure 4. [SEO Check](https://seocheck.co.kr/) · Mobile screenshot, cropped*

The labels below the green button tell a story. A tool can read the page title and Open Graph tags from one HTML document. To inspect robots.txt and sitemap.xml, it may fetch two more files. One submission can leave several distinct paths in a log.

![SiteSpeed explains that it samples server response time five times and fetches page resources and the sitemap](/images/post/who-gets-blocked-next/eond-sitespeed.webp)

*Figure 5. [EOND SiteSpeed](https://sitespeed.eond.com/) · Mobile screenshot, cropped*

The Korean text says SiteSpeed samples server response time five times and downloads resources for the initial page and the sitemap. If five similar requests arrive close together, how many times did someone press the blue button?

Five is the advertised sample count. The origin may see fewer requests if a cache answers some of them, or more if redirects are involved.

![PageSpeed Insights URL field and Analyze button](/images/post/who-gets-blocked-next/pagespeed-insights.webp)

*Figure 6. [Google PageSpeed Insights](https://pagespeed.web.dev/) · Screenshot*

Tools like PageSpeed Insights and GTmetrix can load a page along with scripts and images. Even the numbers in a single report can cover different periods. [Google explains](https://developers.google.com/speed/docs/insights/v5/about) that field data summarizes historical user experiences, while Lighthouse loads the page in a controlled environment. I need to know which measurement I’m comparing with today’s logs.

### 4. Link previews — the recipient hasn’t even read the message

![Slack’s description of how its link preview bot retrieves metadata](/images/post/who-gets-blocked-next/slack-unfurl.webp)

*Figure 7. [Slack Robots](https://api.slack.com/robots) · Screenshot*

When you paste a link into Slack or KakaoTalk, a small card may appear underneath it. Slack says its bot tries to fetch just enough content to extract metadata. [Slack’s developer guide](https://docs.slack.dev/messaging/unfurling-links-in-messages/) also describes how an integrated app can supply a preview.

Imagine a support agent sending a customer a link. A few seconds later the server records a visit. Would I be comfortable telling the customer, “You just opened it”? The first access timestamp and the time the customer remembers tapping the link can both be accurate.

### 5. Screenshots and archives — save today, read tomorrow

![The Wayback Machine capture form](/images/post/who-gets-blocked-next/wayback.webp)

*Figure 8. [Internet Archive Save Page Now](https://web.archive.org/save/) · Screenshot*

A screenshot service loads a page to capture its appearance. The Wayback Machine can save a copy for later use. If ten people read that copy tomorrow, the origin might see none of those visits. If the copy lacks a resource and the browser fetches it from the original site, the origin may see only that fragment.

### 6. Security checks — the investigator leaves a trace

![The VirusTotal URL tab offers both search and scanning](/images/post/who-gets-blocked-next/virustotal.webp)

*Figure 9. [VirusTotal](https://www.virustotal.com/gui/home/url) · Screenshot*

The words below the field are worth reading. Looking up [an existing VirusTotal report](https://docs.virustotal.com/docs/results-reports) and requesting a fresh scan are two different events. [urlscan.io describes](https://docs.urlscan.io/about) how a new scan visits the site in an automated browser and records network activity and a screenshot.

If I spot something suspicious at 10:00 and a colleague requests a scan at 10:05, I want to know that before I label the next visit a renewed attack. Recording the scan time can change the interpretation of an incident. Keep customer-specific links and URLs containing credentials out of public scanners.

### 7. Translation and web proxies — what did the reader send?

![Google’s instructions for translating websites and the regional availability notice](/images/post/who-gets-blocked-next/google-translate.webp)

*Figure 10. [Google Translate Help](https://support.google.com/translate/answer/2534559?co=GENIE.Platform%3DDesktop&hl=en) · Screenshot*

I can paste a paragraph into a translator or, where supported, give it the address of the page. In the first case the translator already has the text. In the second, something has to retrieve the document.

When a web proxy fetches the original, the server sees a connection from the proxy. A browser translating a page it already has on the device may have no need to fetch it again. Website translation was a possibility we considered, not a confirmed stage of the campaign.

Looking back at these ten screenshots, I kept thinking about **the person who supplied the URL, the program that contacted the server and the person who read the result**. My logs gave me the clearest view of the middle one. It was easy to write a report as if I had seen all three.

## What did other operators try after the first block?

[In two Hacker News comments](https://news.ycombinator.com/item?id=45029152), r1ch described a site that normally saw about 10,000 unique IPs per day and then had days with over two million. Blocking IPs caught legitimate visitors on networks that reassigned addresses frequently.

That was row four of my table. Our own experience with a reassigned IP led me to recommend shorter blocks.

The operator went on to compare the claimed browser with the HTTP headers it sent, examine TLS and HTTP characteristics, and use cookies to check whether visitors had viewed an ordinary page before reaching an expensive one. I immediately thought of someone opening a link from a message. Going straight to the destination is exactly what I’d expect that person to do.

[Another operator on Reddit](https://www.reddit.com/r/CloudFlare/comments/1s56e8a/how_to_block_traffic_from_us_isp_residential_ip/) described blocking hundreds of US residential IP ranges and locking out real visitors. When someone suggested grouping the traffic by network operator, the reply was simple. Real visitors used that provider too.

[The account from paxkat](https://www.reddit.com/r/sysadmin/comments/1vj2ks4/anyone_seeing_synchronized_homepage_floods_from/) took a different turn. CPU usage at a nonprofit education site jumped from around 20% to 60–90% every minute. The operator initially suspected a scheduled job. Then they found synchronized bursts of homepage requests.

About 112,000 requests came from roughly 92,000 unique IPs. That averages just 1.2 requests per IP. While an investigator might have been looking for one heavy user, the server was busy rebuilding the same page for everyone at once.

The operator reported that a 60-second homepage cache largely eliminated the CPU spikes. They left the origin of the traffic open. That made me want to add a column to Appendix D. **What actually went down?** For that site it was the cost of generating the page.

These are firsthand accounts. I haven’t reviewed their raw logs, and none establishes that a single person cycled through the services in my table.

## How much should a preview bot be allowed to do?

A preview of a public article and a preview of a single-use link can have very different consequences. [OneTimeSecret’s release notes for 0.27.0](https://github.com/onetimesecret/onetimesecret/blob/main/CHANGELOG.rst) describe changes so that HEAD requests on certain read routes no longer consume a one-time view. Another route returns HTTP 405 for that method.

A perfectly ordinary preview can expose an application design problem. For the proposal in row five, I’d ask the operations team which requests warrant a restriction, and the application team a separate question. **Can the server tell a preview from a person actually using the link?**

## Would JA4 settle it?

JA4 summarizes properties of a client’s TLS handshake. That makes it interesting for grouping traffic across addresses. Operators reported mixed results.

- [One operator](https://news.ycombinator.com/item?id=49631369) found JA4 useful for rate limiting proxy-based scraping but saw little benefit against the large attack under discussion.
- [Another](https://news.ycombinator.com/item?id=49744864) described the collateral damage of blocking a fingerprint shared by many ordinary browsers.

A fingerprint can help me decide which requests to investigate together. Blocking everyone in that group could repeat the mistake we made with residential IPs.

## Where should I look after the next block?

If I’d checked only whether overseas traffic stopped, Appendix D could have ended at row one.

Next time I want to start with **the activity on the feature we’re trying to protect**. For link lookups, I’d compare similar periods before and after each change. How many distinct links were requested in quick succession, including requests from newly seen addresses? Which visits line up with previews, our own security checks or what a customer did next?

If an IP disappears and the suspicious lookups continue, we need another row. If the lookups fall, I also want to know whether legitimate customers still complete the task. The time a customer spends waiting for a block to expire belongs in the cost of that decision.

I started out looking for the attacker’s IP.

Then I looked for tools. I traced connections. Now I’m reading about how HTML validators and chat apps open links.

The blocklist kept getting longer. My picture of the person behind it kept getting less distinct.

**Had we been blocking the attacker, or just the parts of the internet they borrowed for a while?**
