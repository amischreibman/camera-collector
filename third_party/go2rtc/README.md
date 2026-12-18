# go2rtc (bundled)

The app runs [go2rtc](https://github.com/AlexxIT/go2rtc) v1.9.14 (MIT, Copyright (c) 2022 Alexey Khit, see
`LICENSE.go2rtc`) to connect to the cameras.

It is built with `go2rtc-xiaomi-control.patch` from
[homebridge-xiaomi-go2rtc](https://github.com/moguennouni/homebridge-xiaomi-go2rtc) (MIT, see
`LICENSE.xiaomi-control-patch`). The patch adds `POST /api/xiaomi/command`, used here for pan/tilt of Xiaomi cameras
(MISS command `0x112`). This is an unofficial build: do not report its issues to the go2rtc project.

`go2rtc-xiaomi-remote.patch` lets Xiaomi `cs2` cameras in another network connect through the CS2 servers (UDP hole
punching), as the Mi Home app does. `pkg/xiaomi/miss/cs2/server.go` comes from
[xiaomi-pc-view](https://github.com/genosajd/xiaomi-pc-view) (MIT, see `LICENSE.xiaomi-pc-view`). Enabled with `p2p=server`
in the `xiaomi://` URL, and used automatically when the camera does not answer in the LAN.

`go2rtc-xiaomi-shared.patch` lists the cameras in homes that other Mi Home users shared with the account (family
sharing: they are not in `device_list_page`), and takes the CS2 servers of the camera's region from the `init_string`
of `miss_get_vendor` (decoded like `PPPP_DecodeString`), instead of the EU servers only. When the home router is
behind the provider's NAT (UPnP reports a private / 100.64.0.0/10 WAN address), it opens the UDP port on the router
with UPnP and gives the CS2 servers the router's WAN address, so a camera in another home of the same provider
connects through the provider's network. go2rtc.exe needs an inbound UDP allow rule in Windows Firewall for this. Both lenses of a dual-lens camera (same
`did` and quality) play in one session (`pkg/xiaomi/miss/shared.go`), so the camera keeps a free session for the
Mi Home app; `share=0` in the URL turns this off.

`src/renderer/vendor/video-rtc.js` is go2rtc's browser player (same license).
