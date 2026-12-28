---
title: "I Fit 5.27 Million IP Addresses into 6.3 MB. Then I Dropped the Bloom Filter."
date: 2026-12-28
author: "HyeongKwan Lee"
draft: false
featured: false
categories: ["Security Research", "Network Security"]
tags: ["Code", "Bloom Filter", "Residential Proxy", "anonymous-vps", "Layer3 Intel", "Log Analysis"]
description: "A 1% false positive rate cut the estimated match-rate ratio from 92× to 31×. See the math, compare index sizes for 5.27 million IPs, and reproduce a false positive with three IPs."
translationKey: "2026-12-28-residential-proxy-bloom-filter"
---

I fit 5.27 million IP addresses into a 6.3 MB Bloom filter. I was proud enough to make an infographic. Right across the middle, in big type, it said **1.69 GB → 6.3 MB**.

Before I posted it, I reached for a calculator.

```text
5,270,115 × 4 bytes = 21,080,460 bytes
```

An IPv4 address takes four bytes. I could keep every address in just 21 MB.

Wait. Had I just built a tool that could tell me an IP was on my list when it wasn't, all to save 15 MB?

## I had already removed 74.8 million addresses

In [my previous post](/en/post/2026-12-20-residential-proxy/), I looked at how an ordinary home internet connection can become somebody else's proxy exit. This time I wanted to take a day's worth of web access logs and find **IPs that repeatedly appeared as residential proxy exits**. I wanted to do it locally, without sending each visitor's IP to an external API.

The Layer3 Intel residential proxy feed I used for [anonymous-vps](https://github.com/windshock/anonymous-vps) was a 1.69 GB gzipped CSV. This snapshot contained 80,052,746 unique IPv4 addresses. Each row also told me how often the address had appeared over the past 30 days and when it was last seen.

Which addresses would you keep?

| Example connection | Days seen out of 30 | Seen yesterday? | On my list? |
|---|---:|---|---|
| A | 1 | Yes | No |
| B | 26 | Yes | Yes |
| C | 29 | No | Yes |

If I'm investigating something that happened yesterday, A might be a better lead than C. If I'm looking for persistent exits, I'd start with B and C. A single yes/no field loses that distinction.

### Why 25 days?

A cutoff of 20 days would give me exactly the same two addresses in that example. So where did 25 come from?

I started by flagging every address ever seen as a proxy during the window. Plenty of regular visitors showed up. I split the IPs into two samples, addresses used in confirmed attacks and addresses from regular visits, then compared the share of each sample in three groups.

| Days observed as a proxy exit | What I found |
|---|---|
| 1–7 | A larger share of regular visitor IPs fell here. |
| 8–24 | Attack IPs were more likely to fall here, though regular visitors still showed up fairly often. |
| 25–30 | These addresses were common among attack IPs and rare among regular visitor IPs. |

The last group showed the clearest separation. I excluded monitoring probes from the attack sample and sampled regular visitors again across weekday daytime, weekday evenings and weekends.

**46.2% of attack IPs met the 25-day threshold, compared with 0.5% of regular visitor IPs.** That's a roughly 92-fold difference. That's why I chose this range for the persistent-exit list.

The denominator matters. The 46.2% starts with IPs already known to have been used in attacks. To estimate the probability of an attack given a match, I'd also need the prevalence of attacks in the traffic I'm analyzing.

I didn't test every possible cutoff. There's no evidence here of a sudden jump in risk between days 24 and 25. A proxy that first appeared yesterday will miss this list entirely, however suspicious its requests look.

I used Layer3 Intel's per-IP API for the sample comparison. For the bulk download, I selected rows with `percent_days_seen >= 83`. In this snapshot the values 83, 86, 90, 93, 96 and 100 corresponded to 25 through 30 days. The API and the feed can report different counts for a given IP, so addresses near the cutoff can switch sides.

That left 5,270,115 addresses, about 6.6% of the feed. **I had discarded over 93% before building the Bloom filter.** I also stripped out the observation frequency and last-seen time. For the same set of addresses, my starting point was 21 MB.

## How does an IP I never inserted get a match?

For each address, a Bloom filter sets several bits to 1. A lookup checks those same positions. If any bit is 0, the address is absent. If they're all 1, the filter can't tell which addresses set them. It returns `MAYBE`.

I ran the [filter builder](https://github.com/windshock/anonymous-vps/blob/3e42846/services/resi-proxy/app/bloom.py) with three example IPs. It allocated 32 bits and picked seven positions per address.

| Operation | IP | Bit positions |
|---|---|---|
| Insert | 192.0.2.1 | 22, 25, **28, 31, 2, 5, 8** |
| Insert | 192.0.2.2 | 28, 29, 30, 31, 0, 1, 2 |
| Insert | 192.0.2.3 | **14**, 7, 0, 25, 18, **11**, 4 |
| Query | **192.0.2.5** | **14, 11, 8, 5, 2, 31, 28** |

I never inserted the address ending in .5. But .3 had set the first two bits it needed, and .1 had set the other five. All seven were 1.

Now imagine that address makes 10,000 requests. **One false positive shows up in 10,000 log lines.** Looking up the same IP in the same filter doesn't roll the dice again.

I picked this tiny example to illustrate the collision. I measured the actual rate separately.

## How a 1% false positive rate took me from 92× to 31×

The result I cared most about in the 25-day comparison was the smaller number. Only **0.5% of regular visitor IPs** met the threshold.

Then I put a filter with a 1% false positive rate in front of it.

I tested addresses outside the 5.27 million entries in the filter and measured a **1.013%** false positive rate. The filter worked exactly as designed. What would happen if I took every `MAYBE` at face value?

I divided the match rate among attack IPs by the match rate among regular visitor IPs. An exact lookup counts only addresses on the list. A Bloom filter also admits a fraction of the addresses outside it.

```text
Expected match rate = share on list + share off list × false positive rate
                    = p + (1 − p) × f
```

I used the earlier API sample rates as the baseline and assumed the same false positive rate for nonmembers in each group. These are estimates. I kept three decimal places so you can follow the arithmetic.

```text
Exact lookup     46.154% ÷ 0.500% ≈ 92.3×

Bloom filter (measured false positive rate of 1.013%)
Attack IPs       46.154% + 53.846% × 0.01013 ≈ 46.699%
Visitor IPs       0.500% + 99.500% × 0.01013 ≈  1.508%

Match-rate ratio 46.699% ÷ 1.508% ≈ 31.0×
```

| Lookup | Attack IPs | Regular visitor IPs | Ratio |
|---|---:|---:|---:|
| Exact baseline | 46.154% | 0.500% | **92.3×** |
| Bloom estimate at the 1% target | 46.692% | 1.495% | 31.2× |
| Bloom estimate at the measured 1.013% | 46.699% | 1.508% | **31.0×** |

The attack match rate barely moved, from 46.2% to 46.7%. The denominator tripled. For every 10,000 regular visitor IPs, I'd expect 50 genuine list matches and about **101 extra matches** from the filter.

**I had picked a threshold that gave me a 92× difference, then shrunk it to 31× to save space.** That's why I decided to drop the Bloom filter as the final lookup.

I could verify every `MAYBE` against an exact list. But if I had to keep that list anyway, what would it cost to download just the list? I also built filters targeting 0.1% and 0.01% to see where they landed.

## Gzip changed the ranking

Every row uses the same 5,270,115 IPv4 addresses. I measured both the file on disk and the gzipped download. One MB is 1,000,000 bytes.

| Format | Uncompressed | Gzipped | False positive rate |
|---|---:|---:|---:|
| Bloom, 1% target | 6.31 MB | 6.32 MB | 1.013% |
| Bloom, 0.1% target | 9.47 MB | 9.47 MB | 0.101% |
| Bloom, 0.01% target | 12.63 MB | 12.63 MB | 0.011% |
| Sorted 32-bit integers | 21.08 MB | **9.64 MB** | 0% |
| /16 index + 16-bit suffixes | **10.80 MB** | 10.04 MB | 0% |
| /16 index + suffixes + observation data | 21.34 MB | **12.33 MB** | 0% |

The two numbers I kept coming back to were **9.47 MB and 9.64 MB**. Another 170 KB bought me exact membership.

The Bloom filter's bits gave gzip very little repetition to work with. Sorting the IPv4 addresses put similar byte sequences next to each other. The plain array compressed to less than half its original size and even beat my custom index on download size.

So why did I choose the 12.33 MB file?

## Split the address in half

Take three sorted addresses.

```text
192.0.2.1
192.0.2.10
192.0.3.15
```

They all start with `192.0`. I store the start and end of that prefix's range once. Within the range, I only need the last two octets as a sorted sequence of 16-bit integers. Here they're 513, 522 and 783.

To look up `192.0.2.10`, I jump to the range for `192.0` and binary-search for 522. The prefix and suffix together identify the full address.

| Component | Calculation | Size |
|---|---|---:|
| Starting offsets and final boundary | 65,537 × 4 bytes | 262,148 bytes |
| Lower 16 bits | 5,270,115 × 2 bytes | 10,540,230 bytes |
| Header and integrity digest | 72 + 32 bytes | 104 bytes |
| Total | | **10,802,482 bytes** |

The feed occupied 26,143 distinct /16 ranges. Among nonempty ranges, the median held 48 addresses and the largest held 32,069. The offset table handles that uneven distribution.

In my single-IP benchmark, median lookup time was about 0.33 µs for the basic /16 index and 1.6 µs for the Bloom filter. I measured membership checks on one setup, excluding IP string conversion, metadata retrieval and display. Both were fast enough.

## Two more bytes per address

The most frustrating moment with the small filter came immediately after it returned `MAYBE`.

“How many days did you see it? When did you last see it?”

I had to reopen the big file to find out. So I added **one byte for observation frequency and one for the number of days since the last sighting**. I keep both arrays in address order. Once I find 522, I can read both values at the same position.

Here's an illustrative result.

```json
{
  "ip": "192.0.2.1",
  "membership": "MATCH",
  "match_type": "exact",
  "percent_days_seen": 96,
  "last_seen_days_ago": 1
}
```

In this snapshot, 96 corresponds to 29 days out of 30. The file stores the age of the last sighting at the snapshot reference time. The current CLI adds the whole days that have elapsed since then. In the example, 1 means roughly a day before the lookup. The exact timestamp is unavailable.

With both fields, the download came to 12.33 MB. Even the Bloom filter targeting 0.01% took 12.63 MB.

## Checking all 5.27 million addresses

**On December 28, 2026, we switched production lookups and the [public CLI](https://github.com/windshock/anonymous-vps/blob/main/scripts/proxy_check.py) to the [exact index](https://github.com/windshock/anonymous-vps/blob/main/scripts/exact_index.py) by default.** The CLI still reads existing Bloom files with `--bloom`.

Before switching, I compared the index with a reference list extracted independently from the same snapshot. Across 5,270,115 addresses, I found zero missing entries, zero extra entries and zero discrepancies in observation percentages. That verifies the conversion of this snapshot. The next check is whether the new file loads automatically when the provider refreshes the feed.

The first exercise pins the experimental version to reproduce the false positive. The second downloads the current CLI under a separate filename for use with your own logs.

## Run the same web log through both lookups

You'll need Python 3.10 or later and NumPy. NumPy builds the exact index in this example. Both readers use only the Python standard library.

```bash
mkdir proxy-lab && cd proxy-lab
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install numpy
base=https://raw.githubusercontent.com/windshock/anonymous-vps/3e42846e6ab7f5b9a4c2817c10087e42c7232faa
curl -fsSLO "$base/services/resi-proxy/app/bloom.py"
curl -fsSLO "$base/scripts/exact_index.py"
curl -fsSLO "$base/scripts/proxy_check.py"
```

Insert three addresses. This deliberately tiny 32-bit filter makes the collision easy to see. It's too small to estimate a real-world false positive rate.

```bash
python3 - <<'PY'
from pathlib import Path
from bloom import build_bloom
from exact_index import build, ip_to_int

ips = ["192.0.2.1", "192.0.2.2", "192.0.2.3"]
feed = Path("demo.csv")
feed.write_text("ip,percent_days_seen\n" +
                "".join(f"{ip},100\n" for ip in ips))
build_bloom(feed, Path("demo.bloom"), min_days=83, fpr=0.01)
build(sorted(ip_to_int(ip) for ip in ips), Path("demo.exact"),
      min_days=25, generated_at=0)
PY
```

The first field in this sample access log is the client IP. All addresses are reserved for documentation. Before using a real log, check whether that field contains the address of a reverse proxy or load balancer.

```bash
cat > demo.log <<'LOG'
192.0.2.1 - - [27/Dec/2026:10:10:00 +0900] "GET /list HTTP/1.1" 200 1240
192.0.2.5 - - [27/Dec/2026:10:10:01 +0900] "GET / HTTP/1.1" 200 2100
192.0.2.1 - - [27/Dec/2026:10:10:02 +0900] "GET /details HTTP/1.1" 200 8300
192.0.2.4 - - [27/Dec/2026:10:10:03 +0900] "GET /help HTTP/1.1" 200 3200
LOG

awk '{print $1}' demo.log | LC_ALL=C sort -u > ips.txt
python3 proxy_check.py --bloom demo.bloom --file ips.txt > bloom.tsv
python3 - <<'PY' > exact.tsv
from exact_index import ExactIndex
with ExactIndex("demo.exact") as index, open("ips.txt") as rows:
    if not index.verify():
        raise SystemExit("Index verification failed")
    for row in rows:
        ip = row.strip()
        print(ip, index.lookup(ip)["membership"], sep="\t")
PY
paste bloom.tsv exact.tsv
```

The Bloom result is on the left and the exact result is on the right.

```text
192.0.2.1	MAYBE	192.0.2.1	MATCH
192.0.2.4	NO	192.0.2.4	NO
192.0.2.5	MAYBE	192.0.2.5	NO
```

The address ending in .5 drops out. Let's pull up the requests from the remaining address.

```bash
awk 'FILENAME == ARGV[1] {if ($2=="MATCH") ip[$1]=1; next} ($1 in ip)' \
  exact.tsv demo.log
```

Two lines remain. Someone opened a product listing and looked at a product two seconds later. I do that when I shop, too.

The exact index established that I had put this IP on a list. Those two log lines tell me very little about who was using the connection at that moment or why.

### Try it on your own access log

Run these commands in the directory containing `access.log`, with the client IPv4 address in the first field. The current CLI runs on Python 3.10 or later with no additional packages.

```bash
set -e
curl -fsSL https://raw.githubusercontent.com/windshock/anonymous-vps/main/scripts/proxy_check.py -o proxy_check_exact.py
python3 proxy_check_exact.py --update
python3 proxy_check_exact.py --info
python3 proxy_check_exact.py 192.0.2.1 --json
awk '$1 ~ /^[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+$/ {print $1}' access.log |
  LC_ALL=C sort -u > visitors.txt
python3 proxy_check_exact.py --file visitors.txt > visitors.tsv
awk 'FILENAME == ARGV[1] {if ($2=="MATCH") ip[$1]=1; next} ($1 in ip)' \
  visitors.tsv access.log > review.log
```

Only `--update` contacts the public mirror. Your query IPs stay local. Check for command errors before treating an empty file as “no candidates.” For historical logs, check the observation window too. Today's snapshot can't establish the route a request took on a particular day last month.

## If I drew that graphic again

I'd add one number to it. **9.64 MB.** That's the size of the sorted IPv4 addresses after gzip. If I'd tried that first, I might have paused a little longer over “1.69 GB → 6.3 MB.”

The file I chose costs another 2.69 MB to download. For that, I get the answers to the two questions I always asked immediately after a match.

**How often did you see it, and when did you last see it?**
