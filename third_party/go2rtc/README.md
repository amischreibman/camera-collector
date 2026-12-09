# go2rtc (bundled)

The app runs [go2rtc](https://github.com/AlexxIT/go2rtc) v1.9.14 (MIT, Copyright (c) 2022 Alexey Khit, see
`LICENSE.go2rtc`) to connect to the cameras.

It is built with `go2rtc-xiaomi-control.patch` from
[homebridge-xiaomi-go2rtc](https://github.com/moguennouni/homebridge-xiaomi-go2rtc) (MIT, see
`LICENSE.xiaomi-control-patch`). The patch adds `POST /api/xiaomi/command`, used here for pan/tilt of Xiaomi cameras
(MISS command `0x112`). This is an unofficial build: do not report its issues to the go2rtc project.

`src/renderer/vendor/video-rtc.js` is go2rtc's browser player (same license).
