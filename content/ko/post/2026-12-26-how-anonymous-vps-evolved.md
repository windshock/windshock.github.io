---
title: "익명 VPS 목록의 16번째 줄이 틀렸다 — anonymous-vps를 만들며 배운 것들"
date: 2026-12-26
author: "이형관"
draft: true
featured: false
categories: ["보안 연구", "네트워크 보안"]
tags: ["anonymous-vps", "위협 인텔리전스", "ASN", "Globalping", "Residential Proxy", "Cloudflare", "Private Relay"]
description: "4월에 만든 익명 VPS 목록의 16번째 줄에는 서로 다른 회사의 정보가 섞여 있었다. 그 한 줄을 고치고, 두 달간 멈춘 자동 갱신을 되살리고, 12월에는 IP 목록이 어제와 똑같아도 매일 Git에 기록을 남기게 된 이야기."
translationKey: "2026-12-26-how-anonymous-vps-evolved"
---

내가 만든 익명 VPS 목록의 16번째 줄에는 서로 다른 회사의 정보가 섞여 있었다. 문제는 그다음 작업을 아주 성실하게 자동화해 뒀다는 거다.

[2026년 4월 1일 첫 커밋의 CSV](https://github.com/windshock/anonymous-vps/blob/2ee026794f384348b714337f696ce26dafcf2102/data/vps-providers.csv#L16)에서 앞의 세 칸만 가져왔다.

| vendor | domain | asn |
|---|---|---|
| Datacamp Limited | coin.host | AS212238 |

이 표를 보면 자연스럽게 한 문장이 만들어진다. Datacamp Limited가 coin.host를 운영하고, 그 서비스에 AS212238을 쓴다.

나도 그렇게 적어 놨다. 그런데 이 셋을 한 줄에 놓을 근거가 있었을까?

## 4월, 엑셀로도 될 것 같았는데

공개된 침해사고 분석 보고서를 읽다 보면 공격에 쓰인 가상 서버의 IP가 나온다. 그 주소를 조회하다 보면 낯익은 호스팅 업체 이름이 또 나온다. 이왕 찾아본 거 다음에 같은 업체가 나오면 바로 알아볼 수 있게 정리해 두고 싶었다.

그렇게 시작한 저장소가 [anonymous-vps](https://github.com/windshock/anonymous-vps)다. 암호화폐로 결제를 받거나 가입할 때 신원 확인을 적게 요구하는 가상 서버 업체들을 모았다.

업체 이름과 도메인까지는 표로 정리하면 됐다. 그런데 다음에 로그에서 만나게 될 건 업체 이름이 아니라 IP 주소다. 업체가 운영하는 네트워크의 번호인 ASN을 알아내고, 그 번호로 어떤 IP 대역이 잡히는지 찾아야 했다.

이걸 매번 손으로 할 생각을 하니 귀찮았다. [첫 커밋](https://github.com/windshock/anonymous-vps/commit/2ee026794f384348b714337f696ce26dafcf2102)에 이미 ASN에서 IP 대역을 뽑고 조회 쿼리를 만드는 스크립트가 들어 있다. 그날 [매주 갱신하는 작업](https://github.com/windshock/anonymous-vps/commit/c57c91f7)까지 붙였다.

다시 16번째 줄을 보자. 도메인을 잘못 적으면 사람이 링크를 한 번 잘못 눌러 볼 수 있다. 그런데 그 옆에 ASN을 적고 쿼리까지 자동으로 만들면 어떻게 될까?

**내가 잘못 연결한 업체 이름으로 그 네트워크의 IP 대역 전체를 조회하게 된다.**

## 8월, 빈칸을 남기는 법을 배웠다

[8월에 정리한 변경 기록](https://github.com/windshock/anonymous-vps/blob/main/CHANGELOG.md)을 보면 저 한 줄은 이렇게 갈라졌다.

| 확인한 운영사 | 도메인 | 소유 관계를 확인한 ASN |
|---|---|---|
| Datacamp Limited | datacamp.co.uk | AS212238 |
| Solar Communications GmbH | coin.host | |

두 번째 줄의 마지막 칸은 일부러 비웠다. 암호화폐 결제를 받는다는 사실은 확인했다. 그 회사가 어느 네트워크를 소유했는지는 별개의 문제였다.

가령 어떤 업체가 다른 회사의 서버를 빌려서 재판매한다고 하자. 그 업체에서 산 서버 한 대의 IP를 조회하면 원래 네트워크를 운영하는 회사의 ASN이 나온다. 그 번호를 재판매 업체 옆에 적어 놓으면, 같은 망을 쓰는 다른 고객들까지 그 업체에서 서버를 산 것처럼 보인다.

이때부터 질문에 따라 파일을 나눴다.

- 어떤 업체가 암호화폐를 받는가? [사업자 목록](https://github.com/windshock/anonymous-vps/blob/main/data/providers.yml)을 본다.
- 그 업체와 이 네트워크는 무슨 관계인가? [ASN 연결 근거](https://github.com/windshock/anonymous-vps/blob/main/data/asns.yml)를 본다.
- 그중 한국으로 분류된 대역은 어디인가? [국가별 위치 정보와 대조한 결과](https://github.com/windshock/anonymous-vps/blob/main/generated/context/kr-localized-cidrs.csv)를 본다.
- 실제 사건에 등장한 주소는 무엇인가? [사건별 IP 목록](https://github.com/windshock/anonymous-vps/blob/main/generated/detection/incident-iocs.csv)을 본다.

IPv4 주소 하나가 사건 보고서에 등장했다면 우선 한 개짜리 범위인 `/32`로 남긴다. 그걸 `/24`로 바꾸려면 나머지 255개 주소까지 묶어도 되는 이유를 따로 설명해야 한다. 이 설명을 생략하기가 생각보다 쉽다. 키보드로는 숫자 두 자리만 고치면 되니까.

## 매주 갱신되는 줄 알았다

8월 기록에는 조금 민망한 내용도 있다. 매주 돌아가게 해 놓은 작업이 6월 22일부터 계속 실패하고 있었다.

ASN 자료를 받아 오던 [sapics/ip-location-db](https://github.com/sapics/ip-location-db)의 디렉터리 구조가 바뀌었다. 내가 코드에 적어 둔 주소로 가면 404가 나왔다. GitHub에는 마지막으로 잘 생성된 CSV가 멀쩡히 남아 있었다.

경로만 바꾸면 끝날 줄 알았는데 새로 고를 수 있는 파일이 여러 개였다. 그중 하나는 IP 범위와 ASN이 잘 들어 있었고, 조직 이름 칸이 비어 있었다. 하필이면 앞에서 이야기한 **업체 이름과 ASN이 정말 맞는지 대조할 때 쓰는 칸**이었다.

결국 조직 이름이 들어 있는 GeoLite2 기반 파일로 바꿨다. 이때 겪은 일이 12월에 파일 하나를 더 만들게 된 이유를 잘 설명해 준다. 이 얘기는 잠시 뒤에 하자.

## 12월, 서버를 빌리지 않아도 남의 IP가 찍힌다

내가 서울에 있는 누군가에게 “여기 접속 잘돼요?”라고 물었다고 하자. 그 사람이 브라우저로 접속해 보고 잘된다고 답해 줬다. 웹 서버에는 누구 IP가 남을까?

[Globalping](https://github.com/windshock/anonymous-vps/blob/main/docs/relay/globalping.md)은 이런 일을 여러 지역에 있는 측정 장비에 부탁할 수 있게 해 준다. 웹 서버에 찍히는 건 측정을 수행한 장비의 출구 IP다. 그 장비가 가정집에 있을 수도 있다.

여기까지 오니 4월에 만든 표에 어느 업체 이름을 써야 할지 모르겠다. 측정을 요청한 사람은 VPS를 한 대도 빌리지 않았다.

그래서 Globalping과 Check-Host는 공개 측정 장비의 출구 주소를 따로 수집하고, 언제 관측했는지 같이 기록했다. 그런데 주소를 모으다 보니 더 궁금한 게 생겼다.

**그 IP에서 온 수많은 요청 중에 내가 지금 보고 있는 이 한 건이 Globalping 측정이었다는 걸 어떻게 알지?**

12월 16일, Globalping에 [이슈 #971](https://github.com/jsdelivr/globalping/issues/971)을 올렸다. 측정 요청에 ID를 넣어 주면 요청을 받은 쪽에서도 어떤 측정이었는지 찾아볼 수 있겠다고 제안했다. 같은 날 [HTTP 요청에 측정 ID 헤더를 추가하는 PR #444](https://github.com/jsdelivr/globalping-probe/pull/444)가 머지됐다.

이 프로젝트를 하면서 꽤 재미있었던 대목이다. 줄곧 IP 주소를 더 모으고 있었는데, 정작 궁금했던 요청 한 건을 확인하는 데 도움이 된 건 HTTP 헤더 한 줄이었다.

[가정용 프록시](/ko/post/2026-12-20-residential-proxy/)도 비슷한 질문을 던졌다. 어제 누군가에게 출구를 빌려준 회선에서 오늘은 그 집 사람이 평범하게 웹 서핑을 할 수 있다. 그래서 저장소에는 [주거용 프록시 피드를 조회하는 코드](https://github.com/windshock/anonymous-vps/tree/main/services/resi-proxy)를 두고, 별도로 공급받는 원본 데이터와 키는 Git에서 뺐다.

## Cloudflare에서 Apple을 빼면 WARP가 남을까?

12월 말에는 꽤 그럴듯한 뺄셈을 하나 해 봤다.

Cloudflare는 IP 대역에 지역 정보를 붙인 Geofeed를 공개한다. Apple도 iCloud Private Relay의 출구 IP 목록을 공개한다. 두 목록에 겹치는 주소가 있다. 그러면 Cloudflare 목록에서 Apple 주소를 빼면 WARP 대역을 골라낼 수 있지 않을까?

계산은 됐다. 그런데 이 결과를 뭐라고 부르면 좋을까?

`warp.csv`라고 저장해 놓으면 다음에 이 파일을 보는 사람은 내가 WARP를 확인했다고 생각할 거다. 몇 달 뒤의 나도 그럴 것 같다.

뺄셈으로 확인한 사실은 딱 두 가지다. Cloudflare Geofeed에 있고, 그 시점의 Apple 목록에 없다. 그래서 붙인 이름이 `CF_GEOFEED_RESIDUAL`이다. 길고 재미없지만, 적어도 나중에 뭘 뺐는지는 알 수 있다.

여기서 한 번 더 꼬였다. Cloudflare가 공개하는 [프록시 IP 대역](https://www.cloudflare.com/ips/)과 [Geofeed](https://api.cloudflare.com/local-ip-ranges.csv)는 서로 다른 목록이다. [처음 구현](https://github.com/windshock/anonymous-vps/commit/4f6b22fe)에서는 프록시 대역에서만 Apple을 뺐다. 이 대역에는 국가 정보가 없으니 한국 행만 뽑으면 잔여 대역이 한 줄도 안 나왔다.

[두 뺄셈을 분리한 뒤](https://github.com/windshock/anonymous-vps/commit/b71a6dc5) 같은 날의 한국 파일을 다시 봤다. Geofeed에서 Apple을 뺀 IPv4 범위가 346개, 주소로는 5,469개였다.

| 12월 26일에 확인한 것 | 결과 |
|---|---|
| 한국으로 표시된 Cloudflare Geofeed에서 Apple 대역을 빼면 IPv4 주소가 몇 개 남나? | 5,469개 |
| 그중 실제로 WARP가 쓰는 주소는 몇 개인가? | 이 자료만으로는 모른다 |

4월에 빈칸으로 남겼어야 했던 ASN이 생각났다.

## 어제와 똑같은 파일을 오늘도 확인했다는 증거

지금은 [같은 폴더](https://github.com/windshock/anonymous-vps/tree/main/generated/context)에 용도가 다른 파일들이 같이 올라간다. 바로 분류 결과를 보고 싶으면 `privacy-egress.csv`를 열면 된다. 나처럼 뺄셈을 다시 해 보고 싶다면 `privacy-membership-v1.csv.gz`를 받으면 된다.

두 번째 파일에는 Cloudflare Geofeed, Apple Private Relay, Cloudflare 프록시 대역, AS13335가 인터넷에 공지한 대역을 출처별로 담았다. 한 IP가 세 목록에 있으면 세 목록에 모두 남겨 둔다. 그래야 다음 사람이 내 분류에 동의하지 않아도 같은 재료로 다른 계산을 해 볼 수 있다.

그리고 작은 JSON 파일이 두 개 더 있다.

- [manifest](https://github.com/windshock/anonymous-vps/blob/main/generated/context/privacy-manifest-v1.json)는 **지금 받은 파일이 어떤 버전인지** 알려 준다. 같은 커밋에서 받은 압축 파일의 해시를 대조할 수 있다.
- [status](https://github.com/windshock/anonymous-vps/blob/main/generated/context/privacy-status-v1.json)는 **각 원본을 마지막으로 언제 정상 수집했는지** 알려 준다. 오늘 수집에 실패했다면 실패한 시각과 마지막으로 성공한 시각이 따로 남는다.

6월에 갱신이 멈췄던 얘기로 돌아가 보자. 어제와 오늘 CSV가 똑같다. 오늘도 받아 봤는데 바뀐 게 없었을까? 아니면 두 달째 404가 나고 있을까?

이제는 그 둘을 구별할 수 있다. 그래서 IP 한 개 바뀌지 않은 날에도 작은 상태 파일은 매일 Git에 올라간다.

## 이름은 아직 anonymous-vps다

[지난 글](/ko/post/2026-12-23-who-gets-blocked-next/)에서는 IP를 차단하고 나서 다음에 누가 막힐지를 물었다. 이 저장소를 만들면서는 그보다 한 단계 앞에서 자꾸 멈추게 된다. 내가 이 주소에 붙이려는 이름을 어디까지 확인했을까?

다음으로 풀고 싶은 문제는 시간이다. 오늘 받은 목록으로 지난달의 접속 기록을 조회하면, 오늘 그 IP가 어디에 속하는지는 알 수 있다. 내가 궁금한 건 **그 요청이 들어온 날에도 그랬느냐**는 거다. 당시 자료가 남아 있는 기간부터 날짜를 지정해 조회할 수 있게 만들어 볼 생각이다.

4월 1일의 나한테 지금 저장소를 보여 주면 아마 이런 질문부터 할 것 같다.

“그래서 이 IP, 차단해도 돼?”

그 질문에 답하려면 일단 16번째 줄부터 고쳐야 했다.
