---
title: "How Residential Proxies Get Their IPs and What a Corporate Exit IP Reveals"
date: 2026-12-20
author: "HyeongKwan Lee"
draft: false
featured: false
categories: ["Security Research", "Network Security"]
tags: ["Residential Proxy", "Proxyware", "Spur", "Kimwolf", "Layer3 Intel", "Threat Intelligence", "Security Operations"]
description: "A corporate IP can appear in a residential proxy network even when a visitor supplies the connection. The White House and Kimwolf cases show how to investigate the risk using network and endpoint logs."
translationKey: "2026-12-20-residential-proxy"
---

A visitor’s phone running a bandwidth-sharing app on guest Wi-Fi can make your company’s public IP appear in a residential proxy network. How do you tell that scenario apart from a relay on a workstation that can reach internal services?

## 1. What is a residential proxy?

A residential proxy routes a customer’s internet request through someone else’s device, such as a laptop or a phone. The destination records **the public IP address used by that device** as the source. This is the *exit IP*.

For a security team, the first question is whether someone else’s request actually left through a company address. If it did, which connection and device carried it? Did the organization authorize that use?

### The path of a request

![A customer request passes through a provider and relay device to its destination.](/images/post/residential-proxy/request-en.webp)

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
 A["Customer"]
 B["Provider"]
 C["Relay device"]
 D["Destination"]
 A --> B
 B --> C
 C --> D
```

</details>

In this common arrangement, the response travels back through the relay device and the provider to the customer.

### A visitor on guest Wi-Fi

Suppose a bandwidth-sharing app on a visitor’s phone handles a price check for a customer overseas. The store logs the public IP of the guest network. The visitor may never have opened the store’s website.

Network address translation (NAT) can put many devices behind one public IP. From the store’s logs alone, it can be hard to identify the phone.

### How does this compare with a VPN or a corporate proxy?

| Service | Whose traffic does it carry? | What the destination sees |
| --- | --- | --- |
| Typical VPN | A user sends their own traffic through a VPN server. | The VPN server’s public IP |
| Corporate web proxy | The organization forwards employees’ requests under its web policy. | A corporate egress IP |
| Residential proxy | A third party uses a participating device’s connection. | The public IP used by the relay |

“Residential” is a commercial category. It tells you little about the physical location or the subscriber’s contract. Some VPN apps also include a separate relay component. [1–3]

#### Can this work behind a firewall that blocks inbound connections?

Yes. The app can open an outbound connection to the provider and receive requests over that connection. A review limited to sessions initiated from outside can miss this traffic.

## 2. Who pays, and who earns money?

Customers pay to collect data or see what a website shows people in a particular region. Providers pool connections from many devices. Depending on the arrangement, they compensate device owners or app developers. [1–3]

### Where the money goes

![The provider allocates customer revenue among users, developers and network suppliers.](/images/post/residential-proxy/payment-en.webp)

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
 A["Customer"]
 B["Provider"]
 C["User rewards"]
 D["Developer fees"]
 E["Network contracts"]
 A --> B
 B --> C
 B --> D
 B --> E
```

</details>

At a hypothetical rate of $4 per GB, a customer using 10 GB pays $40. Separate agreements determine how much participants receive. These figures illustrate the calculation.

### How providers recruit devices

| Route | How it works | What to check |
| --- | --- | --- |
| Direct participation | A user installs a bandwidth-sharing app for a reward. | Who installed it, when it ran and whether the organization approved it |
| Embedded software | A developer earns revenue by integrating a relay software development kit (SDK). | The consent screen, the installed version and whether the feature ran |
| Unauthorized installation | An attacker installs a relay without the owner’s knowledge and may sell access. | Installation source, persistence, connections and other signs of compromise |

#### Q01. Did the ISP or registered address holder sell access?

An app on a single device can account for the observation without any agreement involving the ISP or address holder. Establishing a business relationship takes separate evidence.

#### Q02. Do several provider names mean several installed apps?

Providers can resell capacity or draw from the same pool. A list of brands cannot establish the number of apps or identify the original supplier.

#### Q03. Are there legitimate uses?

Customers check local advertising and prices. Others use the same infrastructure to conceal account abuse or high-volume automated requests. An employee’s consent and the company’s authorization are separate questions.

EarnApp and Bright Data illustrate publicly documented business models.

## 3. Which apps can turn a device into an exit?

Searching an inventory for “proxy” can return nothing. The component doing the forwarding may have a different name from the app the user installed.

| Type | Examples | How the device participates |
| --- | --- | --- |
| Bandwidth-sharing app | Honeygain, EarnApp | Users earn rewards for sharing their connection. Corporate network policies still apply. |
| Free VPN | Bright VPN | Its FAQ says that in exchange for free access, Bright Data may collect public web data through the user’s IP. |
| SDK in a VPN | Galleon VPN, Radish VPN | Google found that the apps it examined also enrolled devices as IPIDEA proxy exits. |
| Mobile SDK | Popa SDK | Synthient observed relaying begin when the Android apps it studied launched. |

Some products disclose resource sharing as a condition of free use. In other cases the relay is hard for users to spot. An app name alone is a poor basis for a malware verdict.

### What users intended to install and what actually ran

South Korea’s AhnLab ASEC traced distribution of DigitalPulse and Honeygain to ads on a YouTube download site. In one case a scheduled task ran `FastCleanPlus.exe`, which loaded Honeygain’s `hgsdk.dll`.

ASEC also documented a campaign impersonating Notepad++ and installations of Infatica. The legitimate editor was the lure. The report does not attribute relaying to the editor itself.

Check the download source, signature, bundled modules, startup registration time and process that opened the connection. Findings about specific samples may not apply to other releases.

**Sources** · [Bright VPN FAQ](https://brightvpn.com/faq) · [Google on IPIDEA](https://cloud.google.com/blog/topics/threat-intelligence/disrupting-largest-residential-proxy-network) · [Synthient on Popa](https://synthient.com/blog/popa-from-sourcing-to-distribution) · [Infoblox on bandwidth sharing](https://www.infoblox.com/blog/threat-intelligence/residential-proxies-in-the-wild/) · [ASEC on downloader ads (Korean)](https://asec.ahnlab.com/ko/89293/) · [ASEC on the fake installer (Korean)](https://asec.ahnlab.com/ko/92163/)

## 4. How do Korean IP addresses enter the market?

Several brands can sell access to the same address. This diagram illustrates possible supply and resale paths without implying any particular agreement.

![Several sources feed a pool of exits shared by two services.](/images/post/residential-proxy/supply-en.webp)

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
 A["Sharing app"]
 B["App SDK"]
 C["ISP partner"]
 D["Exit pool"]
 E["Service A"]
 F["Service B"]
 G["Customer"]
 A --> D
 B --> D
 C --> D
 D --> E
 D --> F
 E --> G
 F --> G
```

</details>

### NetNut and DiViNetworks

In its fiscal 2020 annual report to the US Securities and Exchange Commission, Safe-T Group said it acquired all of NetNut and certain business assets of its controlling shareholder, DiViNetworks, in 2019. It described a static residential proxy business built on partnerships with dozens of ISPs across multiple countries.

An ISP agreement can supply exits without individual users running a sharing app. The filing describes the business at the time and does not identify current Korean counterparties.

### Three kinds of public evidence in Korea

| Evidence | What it establishes |
| --- | --- |
| Software distribution | On January 19, 2026, ASEC described a fake Notepad++ installer targeting Korean systems and an operator who installed several relay products, including Honeygain and Infatica. |
| Server-based products | HaiIP advertises rotating proxies on dedicated servers in a KT data center. That establishes a server-based offering in Korea. It leaves household participation and overseas supply agreements open. |
| International sales | Bright Data lists Korean residential, mobile, ISP and data center products separately. The listings establish availability but disclose neither the local suppliers nor their terms. |

**Direct supply by a Korean ISP remains unconfirmed.** The material reviewed did not establish a specific agreement between a smaller Korean ISP or reseller and NetNut or DiViNetworks. Registration records and sales regions alone cannot establish a partnership.

**Sources** · [Safe-T Group annual report](https://www.sec.gov/Archives/edgar/data/1725332/000121390021016788/f20f2020_safetgroup.htm) · [ASEC (Korean)](https://asec.ahnlab.com/ko/92163/) · [HaiIP (Korean)](https://www.haiip.net/dynamic/proxy.php) · [Bright Data Korea](https://brightdata.co.kr/locations/kr)

## 5. What does Layer3 Intel measure?

Layer3 Intel, Inc. sells information that helps customers assess whether a connection passed through a proxy or VPN. Its website says it was built in New York. What the company measures and what a customer can retrieve depend on the product.

| Product | Use | Limitation |
| --- | --- | --- |
| Public IP Intel pages | Review daily activity and exit counts by autonomous system number (ASN) or prefix. | Aggregate counts omit the host portion of the address and the user’s identity. |
| Intel API | Check a candidate IP’s last observation date, days seen and associated providers. | The free Open API and authenticated API expose different fields. |
| Data Feed | Match a file of recently observed exits against an asset inventory. | A last-seen timestamp cannot reconstruct every request. |
| Tripwire | Assess a connection as it reaches an integrated service. | A live assessment answers a different question from historical network statistics. |

At the time of review, authenticated Intel API subscriptions started at $100 a month. The full feed was a separate purchase. API credits did not cover file downloads. Section 11 covers the new-account allowance. [5–7]

### How much confidence should you place in a result?

Layer3 Intel describes its use of commercial proxies, documents its daily statistics and IP lookup fields, and reports cross-checks in the White House case. Those details help readers interpret a hit.

Short-lived devices and services outside the sample can escape detection. The available material does not establish market-wide coverage or a false-positive rate for a particular company. Accuracy figures for one product cannot be assumed to apply to another.

**Sources** · [Layer3 Intel](https://layer3intel.com/) · [Documentation](https://docs.layer3intel.com/docs) · [IP Intel](https://layer3intel.com/context) · [Open API](https://docs.layer3intel.com/docs/intel-api/open-api) · [Contact](https://layer3intel.com/contact)

## 6. How proxy enumeration works

Researchers send repeated requests through commercial proxy services and record the source IPs that arrive at a destination they can observe. Layer3 Intel outlined this method in its account of the White House observations.

### How one service can produce many exits

![Requests through different exits reach the same collector.](/images/post/residential-proxy/measurement-en.webp)

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
 A["Test request"]
 B["Proxy service"]
 C["Exit A"]
 D["Exit B"]
 E["Collector"]
 F["IP counts"]
 A --> B
 B --> C
 B --> D
 C --> E
 D --> E
 E --> F
```

</details>

This diagram reconstructs the concept from the public account. The exact placement of collectors and implementation details remain unknown.

| Stage | What happens |
| --- | --- |
| 1. Use rotating services | Layer3 Intel says it used several services with rotating exits worldwide. It did not request access to a particular institution’s internal network. |
| 2. Record exits | Each request travels through a device or server chosen by the service. The destination sees the final public IP. The service may select an exit repeatedly. |
| 3. Count distinct observations | Group records by IP and time to distinguish unique addresses, active days and total observations. The same address seen through two services counts once as a unique IP. |
| 4. Check registration | Match the IP to the network and prefix at the time. Establishing whether the registrant owned the device requires internal records. |

Suppose exit A appears three times on Monday, then A and B each appear once on Tuesday. That gives **two exits, two active days and five observations**. The number of devices and customers remains unknown.

### Why counts make poor usage estimates

Measurement frequency, exit selection and device availability all affect counts. Providers that share supply can produce correlated observations. A missed observation also leaves open the possibility that relaying occurred between samples.

**Sources** · [Layer3 Intel’s methodology](https://layer3intel.com/blog/residential-proxies-white-house-network) · [IP lookup fields](https://docs.layer3intel.com/docs/intel-api/addresses) · [Feed documentation](https://docs.layer3intel.com/docs/data-feed/overview)

## 7. Proxy exits on a network registered to the White House

On November 4, 2026, Layer3 Intel reported residential proxy exits on AS2650, a network registered to the Executive Office of the President of the United States. Security journalist Brian Krebs published additional reporting that day.

### October 5 through November 3, 2026

| Public IPs | Days with observations | Observations | Services offering the exits |
| --- | --- | --- | --- |
| 6 | 26 of 30 | 236 | 28 |

### What the sources established

**Layer3 Intel’s measurements.** The team said it encountered AS2650 while using globally rotating proxies. About half of the observations fell between 5 p.m. and midnight US Eastern time. The researchers suggested a device used by an individual as one explanation but could identify neither a device nor a user.

**Cross-checks with Spur and Synthient.** Layer3 Intel reported that both companies’ public lookup pages also classified the addresses as proxy exits. That supports the classification. It does not show that either company independently reproduced all 236 observations.

**Brian Krebs’s reporting.** Krebs reported that Synthient linked activity on AS2650 to Infatica installations in multiple Windows 11 environments. He attributed that finding to Synthient and said the White House had not immediately responded to a request for comment.

Keep the original measurement, third-party analysis and internal confirmation separate. Layer3 Intel said it retained raw logs for this case and was willing to share them with the appropriate authorities. Other organizations may have different access to historical records.

Twenty-eight services do not imply 28 installed apps. Comparing organizations by raw counts also requires comparable samples and observation windows.

**Sources** · [Layer3 Intel’s original report](https://layer3intel.com/blog/residential-proxies-white-house-network) · [Brian Krebs’s coverage](https://krebsonsecurity.com/2026/11/want-to-rent-an-internet-address-at-the-white-house/)

## 8. What can an outside observer conclude?

The destination sees the public IP that delivered the test request. It cannot directly identify the device behind that IP or inspect its installed apps. [4]

#### Q04. Does each observation represent an attack?

No. Each count represents an observed exit. Sampling frequency and provider selection affect that count. It cannot tell you how many attacks, customers, bytes or internal devices were involved.

#### Q05. Does weekend activity point to an always-on server?

A weekend worker’s laptop, a visitor’s phone, a desktop left on or a server could all explain the pattern. The day of the week cannot identify the device or place it on the employee network.

#### Q06. Does an observation establish internal access or data loss?

Public measurements alone cannot establish either. A more immediate risk is that websites attribute third-party activity to the company, damaging IP reputation or restricting access. Section 9 explains how to distinguish a possible path from actual impact.

#### Q07. How do you investigate a possible false positive?

Check for leased or shared addresses, reassignment, reporting delays and classification errors. Verify who used the address at the time separately from whether it carried proxy traffic.

## 9. Can a residential proxy provide a path into a corporate network?

A workstation can open a connection to an external relay service and forward a request it receives over that connection to an internal application. The application may log **the workstation’s private IP** as the source. A perimeter firewall that blocks new inbound sessions may never see a new inbound connection.

### What Spur tested

On January 26, 2026, Spur reported that almost every residential proxy service it tested allowed local network access by default. That finding applies to the services and configurations tested at the time. Network segmentation and access policies determine what a particular device can reach.

### The Kimwolf botnet

Brian Krebs reported that Kimwolf operators used IPIDEA proxies to reach Android TV boxes on the same local networks as the exits. Some boxes accepted debugging connections without authentication, allowing malware installation. The proxy provided a route. The target device’s authentication settings helped determine the consequences.

### Three questions for an investigation

| Question | Evidence to examine |
| --- | --- |
| Was there a route? | Check the app’s private-address restrictions and the device’s network policy at the time. An isolated guest network may share a public IP with the office. |
| Did a connection occur? | Match internal connections made by the relay process to internal firewall events and destination server logs at the same time. |
| What actions succeeded? | Check authentication and audit logs for accounts, outcomes, reads and changes. Network connectivity alone does not confer an employee’s login privileges. |

Review services that grant access solely on the strength of an internal source IP first. An exit observation by itself establishes neither internal access nor data loss.

**Sources** · [Spur’s study](https://spur.us/blog/residential-proxy-lateral-movement-risk) · [Krebs on Kimwolf](https://krebsonsecurity.com/2026/01/the-kimwolf-botnet-is-stalking-your-local-network/) · [Google Threat Intelligence on IPIDEA](https://cloud.google.com/blog/topics/threat-intelligence/disrupting-largest-residential-proxy-network)

## 10. What traffic does a relay leave behind?

When a workstation downloads a file, its inbound byte count rises. If it retrieved that file for someone else, it also has to send the data onward. Look at **direction and timing across both connections**.

### An illustrative sequence on one workstation

| Peer | Bytes received by the PC | Bytes sent by the PC |
| --- | --- | --- |
| External site A | 4 MB | 3 KB |
| External site B | 3 MB | 2 KB |
| External site C | 3 MB | 4 KB |
| Suspected relay server | 5 KB | 10.2 MB |

These figures are fictional. The PC receives 10 MB across three sites and shortly afterward sends roughly 10 MB to one peer. If the same process repeats that sequence, investigate whether it is relaying traffic.

### Records to correlate

| Source | Pattern to check | Limitation |
| --- | --- | --- |
| Firewall and flow records | Does data arriving over a long-lived connection precede new connections to several sites? | Session totals alone cannot show the order of transfers within a session. |
| DNS | Are domains associated with a provider queried repeatedly? | A lookup alone cannot prove an application ran or forwarded traffic. |
| Endpoint logs | Compare the processes and loaded modules responsible for the persistent connection and the site visits. | One browser can handle traffic for many tabs and extensions. |

Cloud sync and backups can also produce a receive-then-send pattern. Compare similar devices, approved services and user activity. Encryption, compression and multiplexing can change the byte counts on either side.

**Sources** · [Exit Signs paper](https://arxiv.org/abs/2612.07426) · [Infoblox on corporate DNS traffic](https://www.infoblox.com/blog/threat-intelligence/residential-proxies-in-the-wild/)

## 11. Where should security teams start?

**Preserve short-lived logs while confirming the individual exit IP.** Establish who used the prefix at the time and which public IPs served as internet exits. Prioritize firewall and NAT records with short retention periods. Blocking an entire prefix based on an aggregate count can disrupt legitimate work.

#### Q08. Do I need a paid subscription to check one IP?

At the time of review, the documentation listed 10,000 Intel API credits for new accounts and one credit per public IP lookup. That allows a team to check a shortlist from its asset inventory. The free Open API omits real-time residential proxy intelligence. [5–6]

#### Q09. Will a lookup reveal the device and every observation time?

Individual lookups include the last date seen and the number of days observed in the past 30 days. The separate data feed, listed at $100 per month, includes a last-seen timestamp. Neither provides a complete timeline or identifies the internal device. If an entry has disappeared, ask the provider whether it retains historical records. [5–7]

### Matching an observation to a device

![Match the public IP and time to a NAT record, internal address, device and evidence of relaying.](/images/post/residential-proxy/logs-en.webp)

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
 A["IP and time"]
 B["NAT record"]
 C["Private IP"]
 D["Device"]
 E["Relay evidence"]
 A --> B
 B --> C
 C --> D
 D --> E
```

</details>

| Team | Evidence and decision |
| --- | --- |
| Network operations | Check address assignments for employee networks, guest access and customer leases. Request the exact IP, timestamp, time zone and, if available, source port and destination from the provider. |
| Security operations | Normalize timestamps. Match NAT and firewall sessions to an internal address, then check DHCP and wireless authentication records. Leave attribution open if several devices still fit. |
| Endpoint security | Review endpoint detection and response (EDR) records for external and internal connections made by the relay and related processes. If unauthorized relaying is confirmed, preserve evidence, isolate and remove the software under local procedures, then check for recurrence. |

### References reviewed December 20, 2026

- [1. FBI advisory](https://www.fbi.gov/investigate/cyber/alerts/2026/evading-residential-proxy-networks-protecting-your-devices-from-becoming-a-tool-for-criminals)
- [2. EarnApp compensation](https://help.earnapp.com/hc/en-us/articles/10144294782993-What-is-the-difference-between-EarnApp-for-developers-BrightSDK-and-EarnApp-for-users)
- [3. Bright Data pricing](https://brightdata.com/pricing/proxy-network/residential-proxies)
- [4. White House observations](https://layer3intel.com/blog/residential-proxies-white-house-network)
- [5. Layer3 Intel pricing](https://layer3intel.com/pricing)
- [6. Intel API credits](https://docs.layer3intel.com/docs/intel-api/paid-api) · [IP lookup fields](https://docs.layer3intel.com/docs/intel-api/addresses)
- [7. Data Feed](https://docs.layer3intel.com/docs/data-feed/overview)
