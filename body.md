<!-- claude-projects-attribution: {"github_login":"amischreibman"} -->
_Requested by **Ami** · [project thread](https://claude.ai/code/project/chan_01TSwWRoDYra8t3yvDbc9yGR?thread=cmsg_01TSwWRoDYra8t3yvDbc9yGRD1KkhcRxR1sKCpyFoCRyv2)_

## Why
The Xiaomi login found no camera in any region. The camera is shared through Mi Home family sharing (it sits in another user's home), and `/v2/home/device_list_page` returns only the account's own devices.

## What
New `third_party/go2rtc/go2rtc-xiaomi-shared.patch` (applied after the existing two):
- `GET /api/xiaomi` also reads `/v2/homeroom/gethome` (`fetch_share`) and `/v2/home/home_device_list` for every shared home.
- `getMissURL` decodes the CS2 `init_string` from `miss_get_vendor` (PPPP_DecodeString) and passes the region's servers (`servers=`), instead of the hard-coded EU servers. For an SG camera these are 8.222.236.46, 47.245.109.243, 8.222.237.95.

## Tested on the real account
- Listing: the shared camera (`mxiang.camera.c500os`, region sg) now appears.
- Streaming through the SG servers: the servers answer and send the camera's addresses, but the camera does not answer the hole punch. The camera and this PC are behind the same ISP CGNAT public IP, so hole punching cannot work there; this needs another egress (VPN / other network) or CS2 relay, not covered here.
- With a VPN on the PC (different public IP), the stream works: HEVC 848x480 from the SG servers, verified with a captured frame.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
