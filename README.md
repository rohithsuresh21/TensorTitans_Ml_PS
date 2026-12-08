<div align="center">

<img width="100%" alt="SentinelIQ" src="https://capsule-render.vercel.app/api?type=waving&color=0:1a1410,100:ffb000&height=220&section=header&text=SentinelIQ&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=36&desc=Draw%20a%20restricted%20zone%20and%20get%20alerted%20when%20someone%20enters&descSize=17&descAlignY=58"/>

<img alt="Draw a line nobody should cross / YOLOv11 pose detection / Alerts on Telegram" src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=20&pause=900&color=ffb000&center=true&vCenter=true&width=700&lines=Draw+a+line+nobody+should+cross;YOLOv11+pose+detection;Alerts+on+Telegram"/>

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white) ![YOLOv11](https://img.shields.io/badge/YOLOv11-111F68?style=for-the-badge&logo=yolo&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white) ![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

### [🚀 Open the live demo](https://sentineliq-showcase.vercel.app)

<a href="https://sentineliq-showcase.vercel.app"><img width="92%" alt="Screenshot of the SentinelIQ web demo" src="docs/showcase/hero.jpg"/></a>

</div>

---

## ✨ What it does

A computer-vision security system for CCTV and RTSP feeds. The browser demo has a playable warehouse that simulates the alert flow, draggable pose and zone explainers, and a live detector for people entering a zone you draw. The Python system adds the features below.

| | Feature | Detail |
|:-:|---|---|
| 🚧 | **Zone breach** | Flags a person entering a mapped polygon |
| 🧍 | **Pose states** | Distinguishes faints and hands-up |
| 🎒 | **Carried items** | Rescans intruder crops |
| 📲 | **Telegram** | Sends evidence with a human in the loop |

## 🧭 How it works

```mermaid
flowchart LR
  A[Camera / RTSP / video] --> B[YOLOv11m-pose engine]
  B --> C{Inside zone?}
  C -->|yes| D[Evidence snapshot]
  D --> E[Telegram alert]
  B --> F[FastAPI dashboard]
  D --> G[(SQLite)]
```



## ⚡ Run it

```bash
git clone https://github.com/rohithsuresh21/TensorTitans_Ml_PS.git
cd TensorTitans_Ml_PS
cp .env.example .env
docker compose up
```

## 🔍 Good to know

- The browser demo uses the smaller YOLO11n detector and finds people only. No footage is uploaded.
- Ultralytics YOLO is AGPL-3.0; closed-source commercial use needs their licence.
- Deployment notes: [DEPLOY.md](DEPLOY.md).

📚 The earlier, longer notes are in [docs/README_original.md](docs/README_original.md).

---

<div align="center">

Built by **TensorTitans ML**, with [Rohith M S](https://github.com/rohithsuresh21)

<img width="100%" alt="" src="https://capsule-render.vercel.app/api?type=waving&color=0:ffb000,100:1a1410&height=100&section=footer"/>

</div>
