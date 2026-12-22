# Cricket Rage 25 – 3D Cricket Game

Complete browser-playable 3D cricket game built with **Three.js, JavaScript, and Vite**, featuring realistic PBR player models, multi-phase biomechanical batting animations, full match rules, 5 career arenas, tournament cup, rage challenges, custom team & jersey creator, rankings, achievements, and mobile/PC controls.

**Live Production URL:** https://cricket-rage-25.vercel.app

## Features
- **3D PBR Graphics & Stadiums**: Sculpted anatomical players with painted faces, curved titanium-grille helmets, multi-finger gloves, 3-roll batting pads, spiked shoes, beveled English willow bat, cracked pitch & mown turf bump maps, PMREM IBL reflections, volumetric floodlights, 5 venues (Street → World Final), Day/Dusk/Night, and `LOW / MEDIUM / HIGH / ULTRA` quality presets.
- **Batting & Animations**: 7 distinct multi-phase shots (`Straight Drive`, `Cover Drive`, `Pull Shot`, `Hook Shot`, `Sweep Shot`, `Defensive Block`, `Lofted Six`), RHB/LHB mirroring, impact sparks & FOV punch zoom, turf dust puffs, `EASY`/`PRO` batting assist, and 3-tier `PERFECT / GOOD / POOR` timing.
- **Bowling & Fielding**: Fast, Medium, Off-Spin, Leg-Spin with yorkers, bouncers, swing, googly, doosra, flipper, and cutters; 9 AI fielders with overhead catches, diving stops, boundary saves, wicketkeeper appeals, run-outs, and umpire signals.
- **All 5 Game Modes**: Quick Match (2/5/10 overs + Rookie/Amateur/Pro/Legend), 5-Level Career Mode, 4-Team Knockout Tournament, Practice Nets (Batting & Bowling), and 7 Rage Challenges.
- **Player Management**: Custom Team & live Jersey Color creator, Starting XI name & RHB/LHB editor, Top 10 Batting & Bowling Rankings, XP progression bar, and 8 unlockable Achievements saved in `localStorage`.
- **Cameras & Audio**: Broadcast, Close-Up (`CAM`), Bowler Run-Up, Ball-Follow, Boundary Rope, and slow-motion `● REPLAY` camera; procedural Web Audio bat cracks, stumps, crowd swells, horns, and optional Speech API commentary.

## Controls
- **PC**: `←`/`→` (`A`/`D`) crease move / pitch aim · `W`/`S` pitch length · **Mouse** shot direction · `Space` / Click canvas swing or bowl · `Shift`/`L` loft toggle · `1`–`7` shot presets · `R`/`C` call or cancel run · `P`/`Esc` pause.
- **Mobile**: On-screen `◀`/`▶` move pad, shot/variation chips, `LOFT` toggle, `EASY`/`PRO` chip, and big `SWING`/`BOWL`/`RUN` button.

## Local Development
```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

Every push to `main` automatically builds and deploys to Vercel.
