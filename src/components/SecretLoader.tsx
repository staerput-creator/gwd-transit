import React, { useEffect, useId, useMemo, useRef, useState } from "react";

const SVG_VAULT: readonly string[] = [
  // #01 Перепасовка точек
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a01_arc" d="M 48 68 Q 100 10 152 68" fill="none"/></defs>
  <ellipse cx="36" cy="88" rx="12" ry="3" fill="#94a3b8" opacity="0.4"><animate attributeName="rx" values="12;15;10;12;12" keyTimes="0;0.08;0.18;0.3;1" dur="1.6s" repeatCount="indefinite"/></ellipse>
  <ellipse cx="164" cy="88" rx="12" ry="3" fill="#94a3b8" opacity="0.4"><animate attributeName="rx" values="12;12;15;10;12" keyTimes="0;0.45;0.55;0.65;1" dur="1.6s" repeatCount="indefinite"/></ellipse>
  <g transform="translate(36,74)"><g><animateTransform attributeName="transform" type="scale" values="1,1; 1.2,0.75; 0.85,1.2; 1,1; 1,1" keyTimes="0;0.08;0.18;0.3;1" dur="1.6s" repeatCount="indefinite"/><circle cx="0" cy="0" r="11" fill="#6366f1"/><circle cx="3" cy="-2" r="2" fill="#fff"/></g></g>
  <g transform="translate(164,74)"><g><animateTransform attributeName="transform" type="scale" values="1,1; 1,1; 1.2,0.75; 0.85,1.2; 1,1" keyTimes="0;0.45;0.55;0.65;1" dur="1.6s" repeatCount="indefinite"/><circle cx="0" cy="0" r="11" fill="#6366f1"/><circle cx="-3" cy="-2" r="2" fill="#fff"/></g></g>
  <ellipse cx="100" cy="88" rx="7" ry="2" fill="#94a3b8" opacity="0.35"><animate attributeName="cx" values="48;100;152;100;48" dur="1.6s" repeatCount="indefinite"/><animate attributeName="rx" values="7;4;7;4;7" dur="1.6s" repeatCount="indefinite"/></ellipse>
  <circle cx="0" cy="0" r="7" fill="#f43f5e"><animateMotion dur="1.6s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1"><mpath href="#a01_arc"/></animateMotion></circle>
</svg>`,

  // #02 Чехарда
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <line x1="35" y1="84" x2="165" y2="84" stroke="#475569" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 6"/>
  <circle cx="0" cy="0" r="10" fill="#10b981"><animateMotion dur="2.4s" begin="0s" repeatCount="indefinite" path="M 55 72 Q 100 8 145 72 L 100 72 L 55 72" keyTimes="0;0.33;0.66;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.6 1; 0.4 0 0.6 1"/></circle>
  <circle cx="0" cy="0" r="10" fill="#3b82f6"><animateMotion dur="2.4s" begin="-0.8s" repeatCount="indefinite" path="M 55 72 Q 100 8 145 72 L 100 72 L 55 72" keyTimes="0;0.33;0.66;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.6 1; 0.4 0 0.6 1"/></circle>
  <circle cx="0" cy="0" r="10" fill="#f59e0b"><animateMotion dur="2.4s" begin="-1.6s" repeatCount="indefinite" path="M 55 72 Q 100 8 145 72 L 100 72 L 55 72" keyTimes="0;0.33;0.66;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.6 1; 0.4 0 0.6 1"/></circle>
</svg>`,

  // #03 Колыбель Ньютона
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <rect x="45" y="16" width="110" height="5" rx="2.5" fill="#64748b"/>
  <g transform="translate(68,21)"><g><animateTransform attributeName="transform" type="rotate" values="0; 34; 0; 0; 0" keyTimes="0; 0.25; 0.5; 0.75; 1" calcMode="spline" keySplines="0.2 0.8 0.4 1; 0.6 0 0.8 0.2; 0 0 1 1; 0 0 1 1" dur="1.6s" repeatCount="indefinite"/><line x1="0" y1="0" x2="0" y2="56" stroke="#94a3b8" stroke-width="1.5"/><circle cx="0" cy="58" r="8" fill="#6366f1"/></g></g>
  <g><line x1="84" y1="21" x2="84" y2="77" stroke="#94a3b8" stroke-width="1.5"/><circle cx="84" cy="79" r="8" fill="#818cf8"/><line x1="100" y1="21" x2="100" y2="77" stroke="#94a3b8" stroke-width="1.5"/><circle cx="100" cy="79" r="8" fill="#818cf8"/><line x1="116" y1="21" x2="116" y2="77" stroke="#94a3b8" stroke-width="1.5"/><circle cx="116" cy="79" r="8" fill="#818cf8"/></g>
  <g transform="translate(132,21)"><g><animateTransform attributeName="transform" type="rotate" values="0; 0; 0; -34; 0" keyTimes="0; 0.25; 0.5; 0.75; 1" calcMode="spline" keySplines="0 0 1 1; 0 0 1 1; 0.2 0.8 0.4 1; 0.6 0 0.8 0.2" dur="1.6s" repeatCount="indefinite"/><line x1="0" y1="0" x2="0" y2="56" stroke="#94a3b8" stroke-width="1.5"/><circle cx="0" cy="58" r="8" fill="#f43f5e"/></g></g>
</svg>`,

  // #04 Перетягивание каната
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <line x1="25" y1="82" x2="175" y2="82" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
  <line x1="100" y1="76" x2="100" y2="88" stroke="#ef4444" stroke-width="2" stroke-dasharray="2 2"/>
  <g><animateTransform attributeName="transform" type="translate" values="-12,0; 12,0; -12,0" calcMode="spline" keySplines="0.6 0 0.4 1; 0.6 0 0.4 1" dur="1.8s" repeatCount="indefinite"/><line x1="42" y1="68" x2="158" y2="68" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/><path d="M 100 68 L 96 79 L 104 79 Z" fill="#ef4444"/><circle cx="46" cy="68" r="9" fill="#3b82f6"/><circle cx="68" cy="68" r="9" fill="#60a5fa"/><circle cx="132" cy="68" r="9" fill="#10b981"/><circle cx="154" cy="68" r="9" fill="#34d399"/></g>
  <circle cx="45" cy="78" r="3" fill="#94a3b8" opacity="0"><animate attributeName="opacity" values="0;0.7;0" dur="0.9s" repeatCount="indefinite"/><animate attributeName="cy" values="78;68" dur="0.9s" repeatCount="indefinite"/><animate attributeName="r" values="2;5" dur="0.9s" repeatCount="indefinite"/></circle>
  <circle cx="155" cy="78" r="3" fill="#94a3b8" opacity="0"><animate attributeName="opacity" values="0;0.7;0" begin="0.45s" dur="0.9s" repeatCount="indefinite"/><animate attributeName="cy" values="78;68" begin="0.45s" dur="0.9s" repeatCount="indefinite"/><animate attributeName="r" values="2;5" begin="0.45s" dur="0.9s" repeatCount="indefinite"/></circle>
</svg>`,

  // #05 Орбитальные догонялки
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a05_orbit" d="M 100 22 A 64 28 0 1 1 99.9 22 Z" fill="none"/></defs>
  <g transform="rotate(-12 100 55)">
    <ellipse cx="100" cy="50" rx="64" ry="28" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 4"/>
    <circle cx="0" cy="0" r="8" fill="#8b5cf6"><animateMotion dur="2.0s" repeatCount="indefinite" calcMode="spline" keySplines="0.5 0.1 0.5 0.9" keyTimes="0;1"><mpath href="#a05_orbit"/></animateMotion></circle>
    <circle cx="0" cy="0" r="6.5" fill="#ec4899"><animateMotion dur="2.0s" begin="-0.25s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1" keyTimes="0;1"><mpath href="#a05_orbit"/></animateMotion></circle>
    <circle cx="0" cy="0" r="5" fill="#f43f5e"><animateMotion dur="2.0s" begin="-0.5s" repeatCount="indefinite" calcMode="spline" keySplines="0.3 0 0.7 1" keyTimes="0;1"><mpath href="#a05_orbit"/></animateMotion></circle>
  </g>
</svg>`,

  // #06 Упругий батут
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <line x1="48" y1="74" x2="48" y2="90" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
  <line x1="152" y1="74" x2="152" y2="90" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
  <path d="M 48 74 Q 100 74 152 74" fill="none" stroke="#0ea5e9" stroke-width="4" stroke-linecap="round"><animate attributeName="d" values="M 48 74 Q 100 74 152 74; M 48 74 Q 100 98 152 74; M 48 74 Q 100 66 152 74; M 48 74 Q 100 74 152 74" keyTimes="0; 0.25; 0.45; 1" dur="1.4s" repeatCount="indefinite"/></path>
  <circle cx="100" cy="24" r="10" fill="#f97316"><animate attributeName="cy" values="22; 78; 22" keyTimes="0; 0.28; 1" calcMode="spline" keySplines="0.55 0.05 0.85 0.4; 0.15 0.6 0.35 1" dur="1.4s" repeatCount="indefinite"/><animate attributeName="r" values="10; 11.5; 10" keyTimes="0; 0.28; 1" dur="1.4s" repeatCount="indefinite"/></circle>
</svg>`,

  // #07 Метаболы
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="a07_goo"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo"/><feComposite in="SourceGraphic" in2="goo" operator="atop"/></filter></defs>
  <g filter="url(#a07_goo)">
    <circle cx="100" cy="55" r="16" fill="#06b6d4"/>
    <circle cx="100" cy="55" r="12" fill="#06b6d4"><animate attributeName="cx" values="100; 58; 100; 142; 100" dur="2.4s" repeatCount="indefinite"/></circle>
    <circle cx="100" cy="55" r="12" fill="#06b6d4"><animate attributeName="cx" values="100; 142; 100; 58; 100" dur="2.4s" repeatCount="indefinite"/></circle>
  </g>
</svg>`,

  // #08 Жонглёр
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a08_cascade" d="M 65 72 C 65 18, 135 18, 135 72 C 135 88, 110 88, 100 72 C 90 56, 65 88, 65 72 Z" fill="none"/></defs>
  <path d="M 52 80 Q 65 92 78 80" fill="none" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0,0; 0,4; 0,0" dur="0.8s" repeatCount="indefinite"/></path>
  <path d="M 122 80 Q 135 92 148 80" fill="none" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0,0; 0,4; 0,0" begin="0.4s" dur="0.8s" repeatCount="indefinite"/></path>
  <circle cx="0" cy="0" r="8" fill="#ef4444"><animateMotion dur="2.4s" begin="0s" repeatCount="indefinite"><mpath href="#a08_cascade"/></animateMotion></circle>
  <circle cx="0" cy="0" r="8" fill="#eab308"><animateMotion dur="2.4s" begin="-0.8s" repeatCount="indefinite"><mpath href="#a08_cascade"/></animateMotion></circle>
  <circle cx="0" cy="0" r="8" fill="#22c55e"><animateMotion dur="2.4s" begin="-1.6s" repeatCount="indefinite"><mpath href="#a08_cascade"/></animateMotion></circle>
</svg>`,

  // #09 Волна домино
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <line x1="35" y1="84" x2="165" y2="84" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
  <g transform="translate(50,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#6366f1"><animateTransform attributeName="transform" type="rotate" values="0; 65; 65; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0s" repeatCount="indefinite"/></rect></g>
  <g transform="translate(70,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#7c3aed"><animateTransform attributeName="transform" type="rotate" values="0; 65; 65; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0.12s" repeatCount="indefinite"/></rect></g>
  <g transform="translate(90,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#9333ea"><animateTransform attributeName="transform" type="rotate" values="0; 65; 65; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0.24s" repeatCount="indefinite"/></rect></g>
  <g transform="translate(110,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#c026d3"><animateTransform attributeName="transform" type="rotate" values="0; 65; 65; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0.36s" repeatCount="indefinite"/></rect></g>
  <g transform="translate(130,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#db2777"><animateTransform attributeName="transform" type="rotate" values="0; 65; 65; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0.48s" repeatCount="indefinite"/></rect></g>
  <g transform="translate(150,82)"><rect x="-4" y="-36" width="8" height="36" rx="2" fill="#e11d48"><animateTransform attributeName="transform" type="rotate" values="0; 78; 78; 0; 0" keyTimes="0; 0.15; 0.65; 0.8; 1" dur="2.2s" begin="0.60s" repeatCount="indefinite"/></rect></g>
</svg>`,

  // #10 Магнитный танец
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="100" cy="55" r="8" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0"><animate attributeName="r" values="8; 46" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.8; 0" dur="2s" repeatCount="indefinite"/></circle>
  <g transform="translate(100,55)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2s" repeatCount="indefinite"/><circle cx="-34" cy="0" r="10" fill="#ef4444"><animate attributeName="cx" values="-38; -11; -38" calcMode="spline" keySplines="0.6 0 0.4 1; 0.6 0 0.4 1" dur="2s" repeatCount="indefinite"/></circle><circle cx="34" cy="0" r="10" fill="#3b82f6"><animate attributeName="cx" values="38; 11; 38" calcMode="spline" keySplines="0.6 0 0.4 1; 0.6 0 0.4 1" dur="2s" repeatCount="indefinite"/></circle></g></g>
</svg>`,

  // #11 Котята и клубок
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="a11_cat" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#4338ca"/></linearGradient><path id="a11_throw" d="M 48 68 Q 100 10 152 68" fill="none"/></defs>
  <ellipse cx="36" cy="92" rx="14" ry="3" fill="#94a3b8" opacity="0.3"/><ellipse cx="164" cy="92" rx="14" ry="3" fill="#94a3b8" opacity="0.3"/>
  <g><animateTransform attributeName="transform" type="translate" values="0,0; 0,5; 0,-4; 0,0; 0,0" keyTimes="0;0.08;0.18;0.3;1" dur="1.6s" repeatCount="indefinite"/><path d="M 24 84 Q 10 78 14 64" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round"><animate attributeName="d" values="M 24 84 Q 10 78 14 64; M 24 84 Q 8 70 18 60; M 24 84 Q 10 78 14 64" dur="0.8s" repeatCount="indefinite"/></path><path d="M 24 90 C 24 74, 26 66, 28 60 L 26 50 L 33 56 C 35 55, 39 55, 41 56 L 48 50 L 46 60 C 48 66, 50 74, 50 90 Z" fill="url(#a11_cat)"/><circle cx="34" cy="64" r="1.6" fill="#fff"/><circle cx="42" cy="64" r="1.6" fill="#fff"/></g>
  <g><animateTransform attributeName="transform" type="translate" values="0,0; 0,0; 0,5; 0,-4; 0,0" keyTimes="0;0.45;0.55;0.65;1" dur="1.6s" repeatCount="indefinite"/><path d="M 176 84 Q 190 78 186 64" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round"><animate attributeName="d" values="M 176 84 Q 190 78 186 64; M 176 84 Q 192 70 182 60; M 176 84 Q 190 78 186 64" dur="0.8s" repeatCount="indefinite"/></path><path d="M 150 90 C 150 74, 152 66, 154 60 L 152 50 L 159 56 C 161 55, 165 55, 167 56 L 174 50 L 172 60 C 174 66, 176 74, 176 90 Z" fill="url(#a11_cat)"/><circle cx="158" cy="64" r="1.6" fill="#fff"/><circle cx="166" cy="64" r="1.6" fill="#fff"/></g>
  <g><animateMotion dur="1.6s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.42 0 0.58 1; 0.42 0 0.58 1"><mpath href="#a11_throw"/></animateMotion><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.8s" repeatCount="indefinite"/><circle cx="0" cy="0" r="8" fill="#f43f5e"/><path d="M -5 -3 Q 0 2 5 -3 M -6 2 Q 0 -3 6 2 M -2 -6 Q 3 0 -2 6" fill="none" stroke="#ffe4e6" stroke-width="1.2" stroke-linecap="round"/></g></g>
</svg>`,

  // #12 Кот и лазерная указка
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <line x1="20" y1="88" x2="180" y2="88" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
  <g><animateTransform attributeName="transform" type="translate" values="155,84; 45,84; 155,84" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.7 0 0.3 1; 0.7 0 0.3 1" dur="2.0s" repeatCount="indefinite"/><circle cx="0" cy="0" r="6" fill="#ef4444" opacity="0.35"/><circle cx="0" cy="0" r="3" fill="#ef4444"/></g>
  <g><animateTransform attributeName="transform" type="translate" values="45,86; 130,86; 45,86" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1" dur="2.0s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="translate" values="0,0; 0,-18; 0,0; 0,-18; 0,0" keyTimes="0;0.25;0.5;0.75;1" dur="2.0s" repeatCount="indefinite"/><path d="M -16 0 C -16 -14, -10 -18, 0 -18 C 10 -18, 16 -14, 16 0 Z" fill="#64748b"/><polygon points="-12,-14 -16,-24 -4,-17" fill="#64748b"/><polygon points="12,-14 16,-24 4,-17" fill="#64748b"/><circle cx="-5" cy="-10" r="2" fill="#facc15"/><circle cx="5" cy="-10" r="2" fill="#facc15"/></g></g>
</svg>`,

  // #13 Пчёлы и цветы
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <g id="a13_blossom"><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6"/><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6" transform="rotate(60)"/><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6" transform="rotate(120)"/><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6" transform="rotate(180)"/><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6" transform="rotate(240)"/><path d="M 0,-12 C 4,-12 5,-4 0,0 C -5,-4 -4,-12 0,-12 Z" fill="#f472b6" transform="rotate(300)"/><circle cx="0" cy="0" r="4" fill="#facc15"/></g>
    <g id="a13_bee"><ellipse cx="-1" cy="-6" rx="4" ry="6" fill="#bae6fd" opacity="0.85"><animateTransform attributeName="transform" type="scale" values="1,1; 1,0.3; 1,1" dur="0.12s" repeatCount="indefinite"/></ellipse><polygon points="-9,0 -12,-1.5 -12,1.5" fill="#1e293b"/><ellipse cx="0" cy="0" rx="9" ry="5.5" fill="#fbbf24"/><path d="M -3 -5 L -3 5 M 1 -5.4 L 1 5.4 M 5 -4.2 L 5 4.2" stroke="#1e293b" stroke-width="2"/><circle cx="6" cy="-1.5" r="1.2" fill="#1e293b"/></g>
  </defs>
  <g stroke="#22c55e" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M 45 100 Q 42 82 45 68"/><path d="M 100 100 Q 103 82 100 68"/><path d="M 155 100 Q 152 82 155 68"/></g>
  <g transform="translate(45,68)"><use href="#a13_blossom"><animateTransform attributeName="transform" type="scale" values="1;1.25;0.85;1;1" keyTimes="0;0.15;0.25;0.4;1" dur="2.4s" repeatCount="indefinite"/></use></g>
  <g transform="translate(100,68)"><use href="#a13_blossom"><animateTransform attributeName="transform" type="scale" values="1;1;1.25;0.85;1;1" keyTimes="0;0.33;0.48;0.58;0.73;1" dur="2.4s" repeatCount="indefinite"/></use></g>
  <g transform="translate(155,68)"><use href="#a13_blossom"><animateTransform attributeName="transform" type="scale" values="1;1;1.25;0.85;1" keyTimes="0;0.66;0.81;0.91;1" dur="2.4s" repeatCount="indefinite"/></use></g>
  <g><animateTransform attributeName="transform" type="translate" values="45,22;45,50;45,22;45,22" keyTimes="0;0.2;0.4;1" dur="2.4s" repeatCount="indefinite"/><use href="#a13_bee"/></g>
  <g><animateTransform attributeName="transform" type="translate" values="100,22;100,22;100,50;100,22;100,22" keyTimes="0;0.33;0.53;0.73;1" dur="2.4s" repeatCount="indefinite"/><use href="#a13_bee"/></g>
  <g><animateTransform attributeName="transform" type="translate" values="155,22;155,22;155,50;155,22" keyTimes="0;0.66;0.86;1" dur="2.4s" repeatCount="indefinite"/><use href="#a13_bee"/></g>
</svg>`,

  // #14 Лягушка и муха
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a14_flypath" d="M 140 34 C 165 14, 170 52, 136 46 C 110 40, 118 14, 140 34 Z" fill="none"/></defs>
  <ellipse cx="62" cy="86" rx="34" ry="8" fill="#15803d"/>
  <line x1="74" y1="68" x2="136" y2="38" stroke="#f43f5e" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="74" stroke-dashoffset="74"><animate attributeName="stroke-dashoffset" values="74;74;0;74;74" keyTimes="0;0.42;0.5;0.58;1" dur="2.2s" repeatCount="indefinite"/></line>
  <path d="M 40 84 C 40 62, 84 62, 84 84 Z" fill="#22c55e"/>
  <circle cx="52" cy="64" r="7" fill="#22c55e"/><circle cx="70" cy="64" r="7" fill="#22c55e"/>
  <circle cx="52" cy="64" r="4.5" fill="#fff"/><circle cx="70" cy="64" r="4.5" fill="#fff"/>
  <circle cx="54" cy="63" r="2" fill="#0f172a"><animate attributeName="cx" values="54;55;52;54" dur="2.2s" repeatCount="indefinite"/></circle>
  <circle cx="72" cy="63" r="2" fill="#0f172a"><animate attributeName="cx" values="72;73;70;72" dur="2.2s" repeatCount="indefinite"/></circle>
  <g><animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#a14_flypath"/></animateMotion><ellipse cx="-2" cy="-4" rx="3" ry="4" fill="#cbd5e1" opacity="0.8"/><ellipse cx="2" cy="-4" rx="3" ry="4" fill="#cbd5e1" opacity="0.8"/><circle cx="0" cy="0" r="3.5" fill="#94a3b8"/></g>
</svg>`,

  // #15 Муравьи-грузчики
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a15_clip"><rect x="20" y="15" width="160" height="80" rx="8"/></clipPath><g id="a15_ant"><circle cx="-8" cy="0" r="4" fill="#94a3b8"/><circle cx="0" cy="0" r="3" fill="#94a3b8"/><circle cx="7" cy="-1" r="3.5" fill="#94a3b8"/><path d="M -8 3 L -10 8 M 0 3 L 0 8 M 6 2 L 9 8" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round"/></g></defs>
  <line x1="25" y1="84" x2="175" y2="84" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
  <g clip-path="url(#a15_clip)"><g><animateTransform attributeName="transform" type="translate" from="-80,0" to="210,0" dur="3.0s" repeatCount="indefinite"/><path d="M -10 62 Q 30 34 76 58 Q 30 70 -10 62 Z" fill="#22c55e"/><path d="M -8 62 Q 30 55 72 58" fill="none" stroke="#15803d" stroke-width="1.5"/><use href="#a15_ant" x="6" y="75"/><use href="#a15_ant" x="34" y="75"/><use href="#a15_ant" x="62" y="75"/></g></g>
</svg>`,

  // #16 Осьминог-жонглёр
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="75" cy="36" r="5" fill="#38bdf8" opacity="0.8"><animate attributeName="cy" values="46; 18; 46" dur="1.8s" begin="0s" repeatCount="indefinite"/></circle>
  <circle cx="100" cy="24" r="6.5" fill="#818cf8" opacity="0.85"><animate attributeName="cy" values="42; 14; 42" dur="1.8s" begin="-0.6s" repeatCount="indefinite"/></circle>
  <circle cx="125" cy="36" r="5" fill="#38bdf8" opacity="0.8"><animate attributeName="cy" values="46; 18; 46" dur="1.8s" begin="-1.2s" repeatCount="indefinite"/></circle>
  <g fill="none" stroke="#ec4899" stroke-width="5" stroke-linecap="round">
    <path d="M 86 78 Q 66 86 62 72"><animate attributeName="d" values="M 86 78 Q 66 86 62 72; M 86 78 Q 70 94 58 84; M 86 78 Q 66 86 62 72" dur="1.2s" repeatCount="indefinite"/></path>
    <path d="M 114 78 Q 134 86 138 72"><animate attributeName="d" values="M 114 78 Q 134 86 138 72; M 114 78 Q 130 94 142 84; M 114 78 Q 134 86 138 72" dur="1.2s" repeatCount="indefinite"/></path>
    <path d="M 94 82 Q 86 96 78 92"><animate attributeName="d" values="M 94 82 Q 86 96 78 92; M 94 82 Q 92 98 84 96; M 94 82 Q 86 96 78 92" dur="1.2s" repeatCount="indefinite"/></path>
    <path d="M 106 82 Q 114 96 122 92"><animate attributeName="d" values="M 106 82 Q 114 96 122 92; M 106 82 Q 108 98 116 96; M 106 82 Q 114 96 122 92" dur="1.2s" repeatCount="indefinite"/></path>
  </g>
  <circle cx="100" cy="64" r="18" fill="#ec4899"/><circle cx="93" cy="63" r="3" fill="#fff"/><circle cx="107" cy="63" r="3" fill="#fff"/><circle cx="93" cy="63" r="1.5" fill="#0f172a"/><circle cx="107" cy="63" r="1.5" fill="#0f172a"/>
</svg>`,

  // #17 Пингвин на горке
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a17_slide" d="M 38 36 Q 82 38 112 78 Q 140 94 164 78 Q 140 16 38 36" fill="none"/></defs>
  <path d="M 24 88 L 24 44 Q 65 44 105 88 Z" fill="#bae6fd"/>
  <path d="M 102 88 Q 124 82 146 88 T 184 88 L 184 96 L 102 96 Z" fill="#0284c7"/>
  <circle cx="116" cy="82" r="3" fill="#38bdf8" opacity="0"><animate attributeName="cy" values="82;62" keyTimes="0;1" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.32;0.38;0.55;1" dur="2.2s" repeatCount="indefinite"/></circle>
  <g><animateMotion dur="2.2s" repeatCount="indefinite" rotate="auto"><mpath href="#a17_slide"/></animateMotion><ellipse cx="0" cy="0" rx="11" ry="7" fill="#334155"/><ellipse cx="1" cy="2" rx="7" ry="4" fill="#f8fafc"/><polygon points="10,-1 15,1 10,3" fill="#f97316"/></g>
</svg>`,

  // #18 Светлячки в банке
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <rect x="86" y="16" width="28" height="9" rx="2" fill="#b45309"/>
  <path d="M 82 25 H 118 V 33 C 126 36, 128 42, 128 50 V 84 C 128 91, 122 95, 114 95 H 86 C 78 95, 72 91, 72 84 V 50 C 72 42, 74 36, 82 33 Z" fill="#0f172a" fill-opacity="0.35" stroke="#64748b" stroke-width="2.5"/>
  <path d="M 79 48 V 80" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.4"/>
  <circle cx="92" cy="60" r="3" fill="#facc15"><animate attributeName="cx" values="88;112;96;88" dur="3.0s" repeatCount="indefinite"/><animate attributeName="cy" values="55;75;48;55" dur="3.0s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.3;1;0.3" dur="1.2s" repeatCount="indefinite"/></circle>
  <circle cx="108" cy="70" r="2.5" fill="#fde047"><animate attributeName="cx" values="112;86;104;112" dur="2.6s" repeatCount="indefinite"/><animate attributeName="cy" values="78;52;68;78" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0.2;1" dur="1.0s" repeatCount="indefinite"/></circle>
  <circle cx="100" cy="52" r="2.5" fill="#fef08a"><animate attributeName="cx" values="100;114;84;100" dur="3.4s" repeatCount="indefinite"/><animate attributeName="cy" values="46;64;82;46" dur="3.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" repeatCount="indefinite"/></circle>
</svg>`,

  // #19 Жизненный цикл ростка
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 65 88 Q 100 76 135 88 Z" fill="#92400e"/>
  <path d="M 100 84 Q 96 62 100 38" fill="none" stroke="#22c55e" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="48" stroke-dashoffset="48"><animate attributeName="stroke-dashoffset" values="48; 0; 0; 48" keyTimes="0; 0.35; 0.85; 1" dur="2.6s" repeatCount="indefinite"/></path>
  <g transform="translate(99,64)"><path d="M 0 0 Q -16 -2 -18 -14 Q -4 -14 0 0 Z" fill="#22c55e"><animateTransform attributeName="transform" type="scale" values="0;0;1;1;0" keyTimes="0;0.2;0.4;0.82;1" dur="2.6s" repeatCount="indefinite"/></path></g>
  <g transform="translate(100,56)"><path d="M 0 0 Q 16 -2 18 -14 Q 4 -14 0 0 Z" fill="#4ade80"><animateTransform attributeName="transform" type="scale" values="0;0;1;1;0" keyTimes="0;0.28;0.48;0.82;1" dur="2.6s" repeatCount="indefinite"/></path></g>
  <g transform="translate(100,36)"><g><animateTransform attributeName="transform" type="scale" values="0;0;1.15;1;0" keyTimes="0;0.4;0.6;0.82;1" dur="2.6s" repeatCount="indefinite"/><circle cx="0" cy="-7" r="6" fill="#f43f5e"/><circle cx="7" cy="0" r="6" fill="#f43f5e"/><circle cx="-7" cy="0" r="6" fill="#f43f5e"/><circle cx="0" cy="7" r="6" fill="#f43f5e"/><circle cx="0" cy="0" r="5" fill="#facc15"/></g></g>
</svg>`,

  // #20 Карп кои
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a20_circle" d="M 100 22 A 33 33 0 1 1 99.9 22 Z" fill="none"/></defs>
  <circle cx="100" cy="55" r="14" fill="none" stroke="#38bdf8" stroke-width="1.5" opacity="0"><animate attributeName="r" values="12; 46" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.7; 0" dur="2.4s" repeatCount="indefinite"/></circle>
  <circle cx="100" cy="55" r="14" fill="none" stroke="#38bdf8" stroke-width="1.5" opacity="0"><animate attributeName="r" values="12; 46" begin="1.2s" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.7; 0" begin="1.2s" dur="2.4s" repeatCount="indefinite"/></circle>
  <g><animateMotion dur="2.8s" repeatCount="indefinite" rotate="auto"><mpath href="#a20_circle"/></animateMotion><path d="M 12 0 C 8 -6, -4 -6, -12 0 C -4 6, 8 6, 12 0 Z" fill="#f97316"/><path d="M -11 0 L -18 -5 L -16 0 L -18 5 Z" fill="#fb923c"><animateTransform attributeName="transform" type="rotate" values="-12 -11 0; 12 -11 0; -12 -11 0" dur="0.4s" repeatCount="indefinite"/></path><circle cx="6" cy="-1.5" r="1.2" fill="#0f172a"/></g>
</svg>`,

  // #21 НЛО на охоте
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <polygon points="88,42 112,42 132,94 68,94" fill="#22c55e" opacity="0.25"><animate attributeName="opacity" values="0;0.35;0.35;0;0" keyTimes="0;0.15;0.7;0.85;1" dur="2.6s" repeatCount="indefinite"/></polygon>
  <circle cx="100" cy="88" r="6" fill="#facc15"><animate attributeName="cy" values="88;88;44;44" keyTimes="0;0.2;0.7;1" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.65;0.75;1" dur="2.6s" repeatCount="indefinite"/></circle>
  <g><animateTransform attributeName="transform" type="translate" values="0,-2; 0,3; 0,-2" dur="1.3s" repeatCount="indefinite"/><path d="M 84 34 C 84 20, 116 20, 116 34 Z" fill="#38bdf8"/><ellipse cx="100" cy="36" rx="28" ry="8" fill="#64748b"/><circle cx="82" cy="36" r="2.2" fill="#facc15"><animate attributeName="opacity" values="1;0.2;1" dur="0.6s" repeatCount="indefinite"/></circle><circle cx="100" cy="38" r="2.2" fill="#4ade80"><animate attributeName="opacity" values="0.2;1;0.2" dur="0.6s" repeatCount="indefinite"/></circle><circle cx="118" cy="36" r="2.2" fill="#facc15"><animate attributeName="opacity" values="1;0.2;1" dur="0.6s" repeatCount="indefinite"/></circle></g>
</svg>`,

  // #22 Ракета на орбите
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a22_orb" d="M 100 18 A 66 36 0 1 1 99.9 18 Z" fill="none"/></defs>
  <circle cx="100" cy="55" r="20" fill="#6366f1"/>
  <ellipse cx="100" cy="55" rx="34" ry="8" fill="none" stroke="#a5b4fc" stroke-width="3" transform="rotate(-18 100 55)"/>
  <ellipse cx="100" cy="54" rx="66" ry="36" fill="none" stroke="#475569" stroke-width="1" stroke-dasharray="3 4"/>
  <g><animateMotion dur="2.6s" repeatCount="indefinite" rotate="auto"><mpath href="#a22_orb"/></animateMotion><polygon points="-10,-3 -19,0 -10,3" fill="#f97316"><animate attributeName="points" values="-10,-3 -18,0 -10,3; -10,-3 -24,0 -10,3; -10,-3 -18,0 -10,3" dur="0.2s" repeatCount="indefinite"/></polygon><path d="M 12 0 C 6 -6, -4 -6, -10 -4 L -10 4 C -4 6, 6 6, 12 0 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/><circle cx="2" cy="0" r="2.2" fill="#38bdf8"/></g>
</svg>`,

  // #23 Чёрная дыра
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="a23_glow" cx="50%" cy="50%" r="50%"><stop offset="40%" stop-color="#f97316" stop-opacity="0.9"/><stop offset="70%" stop-color="#9333ea" stop-opacity="0.4"/><stop offset="100%" stop-color="#9333ea" stop-opacity="0"/></radialGradient></defs>
  <circle cx="100" cy="55" r="40" fill="url(#a23_glow)"/>
  <g transform="translate(100,55)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite"/><circle cx="0" cy="0" r="26" fill="none" stroke="#fb923c" stroke-width="3" stroke-dasharray="28 18" stroke-linecap="round"/><circle cx="0" cy="0" r="34" fill="none" stroke="#c084fc" stroke-width="2" stroke-dasharray="18 24" stroke-linecap="round"/><circle cx="34" cy="0" r="2.5" fill="#fff"><animate attributeName="cx" values="38; 14" dur="1.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1; 0" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="-34" cy="0" r="2.5" fill="#fde047"><animate attributeName="cx" values="-38; -14" begin="0.6s" dur="1.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1; 0" begin="0.6s" dur="1.2s" repeatCount="indefinite"/></circle></g></g>
  <circle cx="100" cy="55" r="16" fill="#09090b"/>
</svg>`,

  // #24 Фазы Луны
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a24_moon"><circle cx="100" cy="55" r="26"/></clipPath></defs>
  <circle cx="52" cy="30" r="2" fill="#facc15"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" repeatCount="indefinite"/></circle>
  <circle cx="152" cy="36" r="2.5" fill="#facc15"><animate attributeName="opacity" values="1;0.2;1" dur="1.8s" repeatCount="indefinite"/></circle>
  <circle cx="62" cy="84" r="1.8" fill="#fde047"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.2s" repeatCount="indefinite"/></circle>
  <circle cx="144" cy="78" r="2" fill="#fde047"><animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/></circle>
  <circle cx="100" cy="55" r="26" fill="#fef08a"/>
  <g clip-path="url(#a24_moon)"><circle cx="100" cy="55" r="26" fill="#18181b"><animate attributeName="cx" values="46; 100; 154" dur="3.0s" repeatCount="indefinite"/></circle></g>
</svg>`,

  // #25 Радар-сканер
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="100" cy="55" r="38" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
  <circle cx="100" cy="55" r="25" fill="none" stroke="#10b981" stroke-width="1" opacity="0.4"/>
  <circle cx="100" cy="55" r="12" fill="none" stroke="#10b981" stroke-width="1" opacity="0.4"/>
  <line x1="62" y1="55" x2="138" y2="55" stroke="#10b981" stroke-width="1" opacity="0.3"/>
  <line x1="100" y1="17" x2="100" y2="93" stroke="#10b981" stroke-width="1" opacity="0.3"/>
  <g transform="translate(100,55)"><path d="M 0 0 L 0 -38 A 38 38 0 0 1 33 -19 Z" fill="#34d399" opacity="0.45"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.0s" repeatCount="indefinite"/></path></g>
  <circle cx="118" cy="40" r="3" fill="#6ee7b7"><animate attributeName="opacity" values="0;1;0.1;0" keyTimes="0;0.15;0.5;1" dur="2.0s" repeatCount="indefinite"/></circle>
  <circle cx="82" cy="70" r="3" fill="#6ee7b7"><animate attributeName="opacity" values="0;0;1;0.1;0" keyTimes="0;0.55;0.68;0.95;1" dur="2.0s" repeatCount="indefinite"/></circle>
</svg>`,

  // #26 Телепортация
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="100" cy="88" rx="30" ry="7" fill="#334155"/><ellipse cx="100" cy="86" rx="22" ry="4" fill="#38bdf8" opacity="0.7"/>
  <polygon points="100,24 118,52 100,76 82,52" fill="#06b6d4" stroke="#67e8f9" stroke-width="2"><animate attributeName="opacity" values="1;0.1;0.1;1" keyTimes="0;0.35;0.65;1" dur="2.4s" repeatCount="indefinite"/></polygon>
  <g stroke="#67e8f9" stroke-width="2" stroke-linecap="round">
    <line x1="86" y1="84" x2="86" y2="24" stroke-dasharray="12 48"><animate attributeName="stroke-dashoffset" from="0" to="60" dur="0.8s" repeatCount="indefinite"/></line>
    <line x1="100" y1="84" x2="100" y2="18" stroke-dasharray="16 44"><animate attributeName="stroke-dashoffset" from="20" to="80" dur="0.7s" repeatCount="indefinite"/></line>
    <line x1="114" y1="84" x2="114" y2="24" stroke-dasharray="12 48"><animate attributeName="stroke-dashoffset" from="40" to="100" dur="0.9s" repeatCount="indefinite"/></line>
  </g>
</svg>`,

  // #27 Спутник-ретранслятор
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 108 66 A 14 14 0 0 1 122 80" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.5s" begin="0s" repeatCount="indefinite"/></path>
  <path d="M 114 60 A 24 24 0 0 1 134 80" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.5s" begin="0.3s" repeatCount="indefinite"/></path>
  <path d="M 120 54 A 34 34 0 0 1 146 80" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.5s" begin="0.6s" repeatCount="indefinite"/></path>
  <g transform="translate(94,48)"><g><animateTransform attributeName="transform" type="rotate" values="-8; 8; -8" dur="2.4s" repeatCount="indefinite"/><rect x="-38" y="-10" width="24" height="16" rx="2" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/><rect x="14" y="-10" width="24" height="16" rx="2" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/><line x1="-14" y1="-2" x2="14" y2="-2" stroke="#64748b" stroke-width="3"/><rect x="-9" y="-12" width="18" height="20" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/><path d="M 2 8 L 10 16" stroke="#94a3b8" stroke-width="2"/><circle cx="11" cy="17" r="3" fill="#f43f5e"/></g></g>
</svg>`,

  // #28 ДНК-спираль
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g>
    <g transform="translate(50,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="0s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="0s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="0s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="0s" repeatCount="indefinite"/></circle></g>
    <g transform="translate(70,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="-0.3s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="-0.3s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="-0.3s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="-0.3s" repeatCount="indefinite"/></circle></g>
    <g transform="translate(90,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="-0.6s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="-0.6s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="-0.6s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="-0.6s" repeatCount="indefinite"/></circle></g>
    <g transform="translate(110,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="-0.9s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="-0.9s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="-0.9s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="-0.9s" repeatCount="indefinite"/></circle></g>
    <g transform="translate(130,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="-1.2s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="-1.2s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="-1.2s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="-1.2s" repeatCount="indefinite"/></circle></g>
    <g transform="translate(150,55)"><line x1="0" y1="-24" x2="0" y2="24" stroke="#475569" stroke-width="2"><animate attributeName="y1" values="-24;24;-24" dur="1.8s" begin="-1.5s" repeatCount="indefinite"/><animate attributeName="y2" values="24;-24;24" dur="1.8s" begin="-1.5s" repeatCount="indefinite"/></line><circle cx="0" cy="-24" r="5.5" fill="#6366f1"><animate attributeName="cy" values="-24;24;-24" dur="1.8s" begin="-1.5s" repeatCount="indefinite"/></circle><circle cx="0" cy="24" r="5.5" fill="#ec4899"><animate attributeName="cy" values="24;-24;24" dur="1.8s" begin="-1.5s" repeatCount="indefinite"/></circle></g>
  </g>
</svg>`,

  // #29 Портальная петля
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a29_clip"><rect x="40" y="15" width="120" height="80"/></clipPath></defs>
  <ellipse cx="40" cy="55" rx="7" ry="28" fill="#0ea5e9" opacity="0.25"/><ellipse cx="40" cy="55" rx="5" ry="26" fill="none" stroke="#0284c7" stroke-width="3.5"/>
  <ellipse cx="160" cy="55" rx="7" ry="28" fill="#f97316" opacity="0.25"/><ellipse cx="160" cy="55" rx="5" ry="26" fill="none" stroke="#ea580c" stroke-width="3.5"/>
  <g clip-path="url(#a29_clip)"><g><animateTransform attributeName="transform" type="translate" from="24,55" to="176,55" dur="1.5s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="180" dur="1.5s" repeatCount="indefinite"/><rect x="-11" y="-11" width="22" height="22" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><circle cx="0" cy="0" r="4" fill="#ec4899"/></g></g></g>
</svg>`,

  // #30 Мини-робот
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g><animateTransform attributeName="transform" type="translate" values="0,0; 0,-4; 0,0" dur="1.6s" repeatCount="indefinite"/><line x1="100" y1="30" x2="100" y2="18" stroke="#64748b" stroke-width="3"/><circle cx="100" cy="16" r="4.5" fill="#f43f5e"><animate attributeName="fill" values="#f43f5e; #fb7185; #f43f5e" dur="0.8s" repeatCount="indefinite"/></circle><rect x="58" y="48" width="8" height="20" rx="3" fill="#475569"/><rect x="134" y="48" width="8" height="20" rx="3" fill="#475569"/><rect x="66" y="30" width="68" height="54" rx="14" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/><rect x="75" y="42" width="50" height="26" rx="8" fill="#0f172a"/><circle cx="88" cy="55" r="4" fill="#38bdf8"><animate attributeName="cx" values="86; 96; 86" dur="1.6s" repeatCount="indefinite"/></circle><circle cx="112" cy="55" r="4" fill="#38bdf8"><animate attributeName="cx" values="104; 114; 104" dur="1.6s" repeatCount="indefinite"/></circle></g>
</svg>`,

  // #31 Бесконечный кофе
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a31_cup"><path d="M 74 44 H 122 V 76 C 122 86, 112 90, 98 90 C 84 90, 74 86, 74 76 Z"/></clipPath></defs>
  <path d="M 88 38 Q 84 30 88 22" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"><animate attributeName="opacity" values="0;0.8;0" dur="1.6s" begin="0s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,4; 0,-6" dur="1.6s" begin="0s" repeatCount="indefinite"/></path>
  <path d="M 98 38 Q 102 30 98 20" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"><animate attributeName="opacity" values="0;0.8;0" dur="1.6s" begin="0.5s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,4; 0,-6" dur="1.6s" begin="0.5s" repeatCount="indefinite"/></path>
  <path d="M 108 38 Q 104 30 108 22" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"><animate attributeName="opacity" values="0;0.8;0" dur="1.6s" begin="1.0s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0,4; 0,-6" dur="1.6s" begin="1.0s" repeatCount="indefinite"/></path>
  <path d="M 122 52 C 136 52, 136 74, 122 74" fill="none" stroke="#94a3b8" stroke-width="4.5"/>
  <g clip-path="url(#a31_cup)"><rect x="70" y="90" width="56" height="50" fill="#92400e"><animate attributeName="y" values="90; 48; 48; 90" keyTimes="0; 0.55; 0.85; 1" dur="2.6s" repeatCount="indefinite"/></rect></g>
  <path d="M 74 44 H 122 V 76 C 122 86, 112 90, 98 90 C 84 90, 74 86, 74 76 Z" fill="none" stroke="#94a3b8" stroke-width="3.5"/>
</svg>`,

  // #32 Прыгающий тост
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g><animateTransform attributeName="transform" type="translate" values="100,64; 100,66; 100,24; 100,64" keyTimes="0;0.45;0.72;1" calcMode="spline" keySplines="0.4 0 0.6 1; 0.1 0.8 0.3 1; 0.6 0 0.8 0.4" dur="2.2s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.45;0.85;1" dur="2.2s" repeatCount="indefinite"/><path d="M -16 -12 C -20 -18, -10 -22, 0 -20 C 10 -22, 20 -18, 16 -12 L 15 10 H -15 Z" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/></g></g>
  <g><animateTransform attributeName="transform" type="translate" values="0,0; -1.5,0; 1.5,0; -1.5,0; 0,0; 0,0" keyTimes="0;0.25;0.32;0.39;0.45;1" dur="2.2s" repeatCount="indefinite"/><path d="M 62 56 C 62 48, 70 46, 100 46 C 130 46, 138 48, 138 56 L 140 88 H 60 Z" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/><circle cx="126" cy="76" r="4" fill="#ef4444"><animate attributeName="opacity" values="0.2;1;1;0.2" keyTimes="0;0.2;0.45;0.5" dur="2.2s" repeatCount="indefinite"/></circle><rect x="74" y="64" width="38" height="4" rx="2" fill="#94a3b8"/></g>
</svg>`,

  // #33 Сборка бургера
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 68 80 H 132 C 132 88, 124 92, 100 92 C 76 92, 68 88, 68 80 Z" fill="#f59e0b"/>
  <rect x="66" y="70" width="68" height="10" rx="5" fill="#78350f"><animate attributeName="y" values="20; 70; 70" keyTimes="0; 0.2; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0; 1; 1; 0" keyTimes="0; 0.08; 0.88; 1" dur="2.4s" repeatCount="indefinite"/></rect>
  <polygon points="66,66 134,66 128,74 100,70 72,74" fill="#facc15"><animateTransform attributeName="transform" type="translate" values="0,-45; 0,-45; 0,0; 0,0" keyTimes="0; 0.2; 0.4; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0; 0; 1; 1; 0" keyTimes="0; 0.2; 0.28; 0.88; 1" dur="2.4s" repeatCount="indefinite"/></polygon>
  <path d="M 64 62 Q 74 56 84 62 T 104 62 T 124 62 T 136 62" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0,-45; 0,-45; 0,0; 0,0" keyTimes="0; 0.4; 0.58; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0; 0; 1; 1; 0" keyTimes="0; 0.4; 0.46; 0.88; 1" dur="2.4s" repeatCount="indefinite"/></path>
  <g><animateTransform attributeName="transform" type="translate" values="0,-45; 0,-45; 0,0; 0,0" keyTimes="0; 0.58; 0.76; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0; 0; 1; 1; 0" keyTimes="0; 0.58; 0.64; 0.88; 1" dur="2.4s" repeatCount="indefinite"/><path d="M 68 58 C 68 38, 132 38, 132 58 Z" fill="#f59e0b"/><circle cx="88" cy="48" r="1.5" fill="#fef3c7"/><circle cx="100" cy="45" r="1.5" fill="#fef3c7"/><circle cx="112" cy="49" r="1.5" fill="#fef3c7"/></g>
</svg>`,

  // #34 Песочные часы
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(100,55)"><g><animateTransform attributeName="transform" type="rotate" values="0; 0; 180; 180" keyTimes="0; 0.72; 0.92; 1" calcMode="spline" keySplines="0 0 1 1; 0.5 0 0.5 1; 0 0 1 1" dur="2.6s" repeatCount="indefinite"/><rect x="-24" y="-38" width="48" height="5" rx="2.5" fill="#94a3b8"/><rect x="-24" y="33" width="48" height="5" rx="2.5" fill="#94a3b8"/><polygon points="-16,-28 16,-28 0,-2" fill="#f59e0b"><animate attributeName="points" values="-16,-28 16,-28 0,-2; -2,-6 2,-6 0,-2; -2,-6 2,-6 0,-2" keyTimes="0;0.72;1" dur="2.6s" repeatCount="indefinite"/></polygon><line x1="0" y1="-2" x2="0" y2="30" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 3"><animate attributeName="stroke-dashoffset" from="0" to="-12" dur="0.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.7;0.72;1" dur="2.6s" repeatCount="indefinite"/></line><polygon points="-16,32 16,32 0,32" fill="#f59e0b"><animate attributeName="points" values="-16,32 16,32 0,30; -18,32 18,32 0,8; -18,32 18,32 0,8" keyTimes="0;0.72;1" dur="2.6s" repeatCount="indefinite"/></polygon><path d="M -20 -33 L -20 -26 C -20 -12, -3 -6, -3 0 C -3 6, -20 12, -20 26 L -20 33 H 20 L 20 26 C 20 12, 3 6, 3 0 C 3 -6, 20 -12, 20 -26 L 20 -33 Z" fill="none" stroke="#94a3b8" stroke-width="2.5"/></g></g>
</svg>`,

  // #35 Самолётики по восьмёрке
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a35_inf" d="M 100 55 C 138 15, 182 15, 182 55 C 182 95, 138 95, 100 55 C 62 15, 18 15, 18 55 C 18 95, 62 95, 100 55 Z" fill="none"/><g id="a35_plane"><polygon points="13,0 -9,-8 -5,0" fill="#38bdf8"/><polygon points="13,0 -5,0 -7,4" fill="#0284c7"/><polygon points="13,0 -7,4 -9,8" fill="#7dd3fc"/></g></defs>
  <use href="#a35_inf" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 4"/>
  <use href="#a35_plane"><animateMotion dur="3.0s" repeatCount="indefinite" rotate="auto"><mpath href="#a35_inf"/></animateMotion></use>
  <use href="#a35_plane" opacity="0.82"><animateMotion dur="3.0s" begin="-0.35s" repeatCount="indefinite" rotate="auto"><mpath href="#a35_inf"/></animateMotion></use>
  <use href="#a35_plane" opacity="0.6"><animateMotion dur="3.0s" begin="-0.7s" repeatCount="indefinite" rotate="auto"><mpath href="#a35_inf"/></animateMotion></use>
</svg>`,

  // #36 Маяк в шторм
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <polygon points="100,32 175,14 175,50" fill="#fde047" opacity="0.35"><animateTransform attributeName="transform" type="scale" values="1,1; 0.1,1; -1,1; 0.1,1; 1,1" additive="sum" dur="2.8s" repeatCount="indefinite"/><animate attributeName="points" values="100,32 176,14 176,50; 100,32 104,26 104,38; 100,32 24,14 24,50; 100,32 96,26 96,38; 100,32 176,14 176,50" dur="2.8s" repeatCount="indefinite"/></polygon>
  <polygon points="92,38 108,38 114,88 86,88" fill="#f8fafc" stroke="#334155" stroke-width="2"/><polygon points="90,54 110,54 112,68 88,68" fill="#ef4444"/><rect x="93" y="26" width="14" height="12" fill="#facc15" stroke="#334155" stroke-width="2"/><polygon points="90,26 100,16 110,26" fill="#ef4444"/>
  <path d="M 30 88 Q 50 78 70 88 T 110 88 T 150 88 T 190 88" fill="none" stroke="#0284c7" stroke-width="4" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="-12,0; 12,0; -12,0" dur="2.0s" repeatCount="indefinite"/></path>
  <path d="M 20 96 Q 40 86 60 96 T 100 96 T 140 96 T 180 96" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="12,0; -12,0; 12,0" dur="2.0s" repeatCount="indefinite"/></path>
</svg>`,

  // #37 Листание книги
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 46 82 Q 73 74 100 84 Q 127 74 154 82 L 154 88 Q 127 80 100 90 Q 73 80 46 88 Z" fill="#4f46e5"/>
  <path d="M 50 38 Q 75 30 100 40 V 82 Q 75 72 50 80 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
  <path d="M 100 40 Q 125 30 150 38 V 80 Q 125 72 100 82 Z" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>
  <path d="M 100 40 Q 125 30 150 38 V 80 Q 125 72 100 82 Z" fill="#ffffff" stroke="#6366f1" stroke-width="2"><animate attributeName="d" values="M 100 40 Q 125 30 150 38 V 80 Q 125 72 100 82 Z; M 100 40 Q 100 20 100 26 V 70 Q 100 72 100 82 Z; M 100 40 Q 75 30 50 38 V 80 Q 75 72 100 82 Z" dur="1.4s" repeatCount="indefinite"/></path>
</svg>`,

  // #38 Карандаш рисует
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a38_wave" d="M 35 72 Q 55 48 75 72 T 115 72 T 155 72" fill="none"/></defs>
  <path d="M 35 72 Q 55 48 75 72 T 115 72 T 155 72" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="145" stroke-dashoffset="145"><animate attributeName="stroke-dashoffset" values="145; 0; -145" dur="2.2s" repeatCount="indefinite"/></path>
  <g><animateMotion dur="2.2s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1"><mpath href="#a38_wave"/></animateMotion><g transform="rotate(32)"><polygon points="0,0 -4,-10 4,-10" fill="#fde68a"/><polygon points="0,0 -1.5,-4 1.5,-4" fill="#1e293b"/><rect x="-4" y="-34" width="8" height="24" fill="#f59e0b"/><rect x="-4" y="-40" width="8" height="6" rx="2" fill="#f43f5e"/></g></g>
</svg>`,

  // #39 Пицца-спиннер
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><g id="a39_slice"><path d="M 0 0 L -14 -28 A 32 32 0 0 1 14 -28 Z" fill="#facc15"/><path d="M -14 -28 A 32 32 0 0 1 14 -28" fill="none" stroke="#d97706" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-16" r="3" fill="#dc2626"/><circle cx="-5" cy="-22" r="2.2" fill="#dc2626"/><circle cx="5" cy="-21" r="2.2" fill="#dc2626"/></g></defs>
  <g transform="translate(100,56)">
    <g transform="rotate(0)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="0s" repeatCount="indefinite"/></use></g>
    <g transform="rotate(60)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="0.3s" repeatCount="indefinite"/></use></g>
    <g transform="rotate(120)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="0.6s" repeatCount="indefinite"/></use></g>
    <g transform="rotate(180)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="0.9s" repeatCount="indefinite"/></use></g>
    <g transform="rotate(240)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="1.2s" repeatCount="indefinite"/></use></g>
    <g transform="rotate(300)"><use href="#a39_slice"><animateTransform attributeName="transform" type="translate" values="0,0;0,-8;0,0;0,0" keyTimes="0;0.12;0.24;1" dur="1.8s" begin="1.5s" repeatCount="indefinite"/></use></g>
  </g>
</svg>`,

  // #40 Лава-лампа
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a40_bulb"><polygon points="90,22 110,22 120,74 80,74"/></clipPath><linearGradient id="a40_bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4c1d95"/><stop offset="100%" stop-color="#be185d"/></linearGradient></defs>
  <polygon points="90,22 110,22 120,74 80,74" fill="url(#a40_bg)"/>
  <g clip-path="url(#a40_bulb)">
    <circle cx="96" cy="70" r="10" fill="#fb923c"><animate attributeName="cy" values="72; 28; 72" dur="3.4s" repeatCount="indefinite"/></circle>
    <circle cx="106" cy="34" r="8" fill="#facc15"><animate attributeName="cy" values="30; 72; 30" dur="2.8s" repeatCount="indefinite"/></circle>
    <circle cx="100" cy="54" r="6" fill="#f472b6"><animate attributeName="cy" values="64; 24; 64" dur="2.2s" repeatCount="indefinite"/></circle>
  </g>
  <polygon points="92,14 108,14 110,22 90,22" fill="#64748b"/><polygon points="80,74 120,74 114,94 86,94" fill="#475569"/>
</svg>`,

  // #41 Пинг-понг пакетов
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><path id="a41_cable" d="M 58 55 Q 100 18 142 55" fill="none"/></defs>
  <use href="#a41_cable" stroke="#64748b" stroke-width="2.5" stroke-dasharray="4 4"/>
  <rect x="26" y="34" width="32" height="52" rx="4" fill="#1e293b" stroke="#475569"/><rect x="31" y="42" width="22" height="6" rx="1.5" fill="#334155"/><rect x="31" y="54" width="22" height="6" rx="1.5" fill="#334155"/><rect x="31" y="66" width="22" height="6" rx="1.5" fill="#334155"/>
  <circle cx="35" cy="45" r="1.8" fill="#22c55e"><animate attributeName="opacity" values="1;0.2;1" dur="0.5s" repeatCount="indefinite"/></circle><circle cx="35" cy="57" r="1.8" fill="#38bdf8"><animate attributeName="opacity" values="0.2;1;0.2" dur="0.7s" repeatCount="indefinite"/></circle>
  <rect x="142" y="34" width="32" height="52" rx="4" fill="#1e293b" stroke="#475569"/><rect x="147" y="42" width="22" height="6" rx="1.5" fill="#334155"/><rect x="147" y="54" width="22" height="6" rx="1.5" fill="#334155"/><rect x="147" y="66" width="22" height="6" rx="1.5" fill="#334155"/>
  <circle cx="151" cy="45" r="1.8" fill="#22c55e"><animate attributeName="opacity" values="0.2;1;0.2" dur="0.6s" repeatCount="indefinite"/></circle><circle cx="151" cy="69" r="1.8" fill="#f59e0b"><animate attributeName="opacity" values="1;0.2;1" dur="0.4s" repeatCount="indefinite"/></circle>
  <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#0ea5e9"><animateMotion dur="1.6s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1"><mpath href="#a41_cable"/></animateMotion></rect>
</svg>`,

  // #42 Синхронные шестерни
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(82,60)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4.0s" repeatCount="indefinite"/><circle cx="0" cy="0" r="22" fill="none" stroke="#6366f1" stroke-width="8" stroke-dasharray="8.6 8.6"/><circle cx="0" cy="0" r="16" fill="#6366f1"/><circle cx="0" cy="0" r="7" fill="#18181b"/></g></g>
  <g transform="translate(120,42)"><g><animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="2.8s" repeatCount="indefinite"/><circle cx="0" cy="0" r="15" fill="none" stroke="#ec4899" stroke-width="7" stroke-dasharray="7.8 7.8"/><circle cx="0" cy="0" r="11" fill="#ec4899"/><circle cx="0" cy="0" r="4.5" fill="#18181b"/></g></g>
  <g transform="translate(122,76)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.0s" repeatCount="indefinite"/><circle cx="0" cy="0" r="11" fill="none" stroke="#10b981" stroke-width="6" stroke-dasharray="5.7 5.7"/><circle cx="0" cy="0" r="8" fill="#10b981"/><circle cx="0" cy="0" r="3" fill="#18181b"/></g></g>
</svg>`,

  // #43 Конвейер со сваркой
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="a43_belt"><rect x="30" y="50" width="140" height="32"/></clipPath></defs>
  <rect x="30" y="76" width="140" height="12" rx="6" fill="#334155"/>
  <line x1="38" y1="82" x2="162" y2="82" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 8"><animate attributeName="stroke-dashoffset" from="0" to="-28" dur="0.8s" repeatCount="indefinite"/></line>
  <g clip-path="url(#a43_belt)"><rect x="30" y="58" width="24" height="18" rx="3" fill="#3b82f6"><animate attributeName="x" values="20; 88; 88; 174" keyTimes="0; 0.35; 0.65; 1" dur="2.2s" repeatCount="indefinite"/></rect></g>
  <g><animateTransform attributeName="transform" type="translate" values="0,0; 0,0; 0,18; 0,18; 0,0" keyTimes="0; 0.32; 0.42; 0.62; 0.72" dur="2.2s" repeatCount="indefinite"/><rect x="95" y="12" width="10" height="24" fill="#64748b"/><polygon points="94,36 106,36 100,44" fill="#f59e0b"/></g>
  <g stroke="#facc15" stroke-width="2" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;0;1;0;1;0;0" keyTimes="0;0.42;0.47;0.52;0.57;0.62;1" dur="2.2s" repeatCount="indefinite"/><line x1="100" y1="58" x2="88" y2="48"/><line x1="100" y1="58" x2="112" y2="48"/><line x1="100" y1="58" x2="94" y2="44"/><line x1="100" y1="58" x2="106" y2="44"/></g>
</svg>`,

  // #44 Аркадный пожиратель
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="165" cy="55" r="4.5" fill="#94a3b8"><animate attributeName="cx" from="168" to="76" dur="1.2s" begin="0s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="1.2s" begin="0s" repeatCount="indefinite"/></circle>
  <circle cx="165" cy="55" r="4.5" fill="#94a3b8"><animate attributeName="cx" from="168" to="76" dur="1.2s" begin="-0.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="1.2s" begin="-0.4s" repeatCount="indefinite"/></circle>
  <circle cx="165" cy="55" r="4.5" fill="#f43f5e"><animate attributeName="cx" from="168" to="76" dur="1.2s" begin="-0.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="1.2s" begin="-0.8s" repeatCount="indefinite"/></circle>
  <g transform="translate(68,55)"><path d="M 0 0 L 20 -12 A 22 22 0 1 0 20 12 Z" fill="#facc15"><animate attributeName="d" values="M 0 0 L 20 -13 A 22 22 0 1 0 20 13 Z; M 0 0 L 22 -1 A 22 22 0 1 0 22 1 Z; M 0 0 L 20 -13 A 22 22 0 1 0 20 13 Z" dur="0.4s" repeatCount="indefinite"/></path><circle cx="2" cy="-10" r="2.2" fill="#0f172a"/></g>
</svg>`,

  // #45 Мини-Тетрис
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 68 24 V 90 H 132 V 24" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
  <rect x="72" y="72" width="18" height="14" rx="2" fill="#06b6d4"><animate attributeName="y" values="24; 72; 72" keyTimes="0; 0.25; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.82;0.92;1" dur="2.4s" repeatCount="indefinite"/></rect>
  <rect x="91" y="72" width="18" height="14" rx="2" fill="#a855f7"><animate attributeName="y" values="24; 24; 72; 72" keyTimes="0; 0.25; 0.5; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.25;0.82;0.92;1" dur="2.4s" repeatCount="indefinite"/></rect>
  <rect x="110" y="72" width="18" height="14" rx="2" fill="#f97316"><animate attributeName="y" values="24; 24; 72; 72" keyTimes="0; 0.5; 0.75; 1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.5;0.82;0.92;1" dur="2.4s" repeatCount="indefinite"/></rect>
</svg>`,

  // #46 Клавиши кода
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(46,38)"><rect x="0" y="6" width="30" height="30" rx="6" fill="#334155"/><g><animateTransform attributeName="transform" type="translate" values="0,0; 0,5; 0,0; 0,0" keyTimes="0;0.15;0.3;1" dur="1.5s" begin="0s" repeatCount="indefinite"/><rect x="0" y="0" width="30" height="30" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="2"/><path d="M 18 10 L 11 15 L 18 20" fill="none" stroke="#6366f1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>
  <g transform="translate(85,38)"><rect x="0" y="6" width="30" height="30" rx="6" fill="#334155"/><g><animateTransform attributeName="transform" type="translate" values="0,0; 0,5; 0,0; 0,0" keyTimes="0;0.15;0.3;1" dur="1.5s" begin="0.5s" repeatCount="indefinite"/><rect x="0" y="0" width="30" height="30" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="2"/><line x1="18" y1="9" x2="12" y2="21" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round"/></g></g>
  <g transform="translate(124,38)"><rect x="0" y="6" width="30" height="30" rx="6" fill="#334155"/><g><animateTransform attributeName="transform" type="translate" values="0,0; 0,5; 0,0; 0,0" keyTimes="0;0.15;0.3;1" dur="1.5s" begin="1.0s" repeatCount="indefinite"/><rect x="0" y="0" width="30" height="30" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="2"/><path d="M 12 10 L 19 15 L 12 20" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>
</svg>`,

  // #47 Аудио-спектр
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="a47_eq" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#3b82f6"/><stop offset="50%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>
  <rect x="52" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="16;48;20;36;16" dur="1.1s" repeatCount="indefinite"/><animate attributeName="y" values="69;37;65;49;69" dur="1.1s" repeatCount="indefinite"/></rect>
  <rect x="66" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="32;18;54;24;32" dur="0.9s" repeatCount="indefinite"/><animate attributeName="y" values="53;67;31;61;53" dur="0.9s" repeatCount="indefinite"/></rect>
  <rect x="80" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="48;22;38;60;48" dur="1.2s" repeatCount="indefinite"/><animate attributeName="y" values="37;63;47;25;37" dur="1.2s" repeatCount="indefinite"/></rect>
  <rect x="94" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="24;62;18;44;24" dur="1.0s" repeatCount="indefinite"/><animate attributeName="y" values="61;23;67;41;61" dur="1.0s" repeatCount="indefinite"/></rect>
  <rect x="108" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="50;26;56;20;50" dur="1.3s" repeatCount="indefinite"/><animate attributeName="y" values="35;59;29;65;35" dur="1.3s" repeatCount="indefinite"/></rect>
  <rect x="122" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="20;46;28;52;20" dur="0.95s" repeatCount="indefinite"/><animate attributeName="y" values="65;39;57;33;65" dur="0.95s" repeatCount="indefinite"/></rect>
  <rect x="136" y="45" width="8" height="40" rx="4" fill="url(#a47_eq)"><animate attributeName="height" values="36;16;44;22;36" dur="1.15s" repeatCount="indefinite"/><animate attributeName="y" values="49;69;41;63;49" dur="1.15s" repeatCount="indefinite"/></rect>
</svg>`,

  // #48 Поиск севера
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="100" cy="55" r="34" fill="#f8fafc" stroke="#334155" stroke-width="3"/>
  <circle cx="100" cy="55" r="28" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="2 6"/>
  <line x1="100" y1="23" x2="100" y2="28" stroke="#ef4444" stroke-width="2.5"/><line x1="100" y1="82" x2="100" y2="87" stroke="#64748b" stroke-width="2"/><line x1="68" y1="55" x2="73" y2="55" stroke="#64748b" stroke-width="2"/><line x1="127" y1="55" x2="132" y2="55" stroke="#64748b" stroke-width="2"/>
  <g transform="translate(100,55)"><g><animateTransform attributeName="transform" type="rotate" values="0; 210; 175; 375; 352; 360" keyTimes="0; 0.35; 0.5; 0.78; 0.9; 1" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.6 1; 0.4 0 0.2 1; 0.4 0 0.6 1; 0.4 0 0.6 1" dur="2.8s" repeatCount="indefinite"/><polygon points="0,-22 5,0 -5,0" fill="#ef4444"/><polygon points="0,22 5,0 -5,0" fill="#334155"/><circle cx="0" cy="0" r="3.5" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/></g></g>
</svg>`,

  // #49 Сейфовый замок
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <circle cx="100" cy="55" r="36" fill="#1e293b" stroke="#64748b" stroke-width="3"/>
  <polygon points="100,22 96,15 104,15" fill="#f59e0b"/>
  <g transform="translate(100,55)"><g><animateTransform attributeName="transform" type="rotate" values="0; 120; 120; -60; -60; 240; 360" keyTimes="0; 0.2; 0.3; 0.55; 0.65; 0.85; 1" dur="3.0s" repeatCount="indefinite"/><circle cx="0" cy="0" r="26" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="2 7"/><circle cx="0" cy="0" r="16" fill="#334155" stroke="#cbd5e1" stroke-width="2"/><line x1="0" y1="-16" x2="0" y2="-8" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/></g></g>
</svg>`,

  // #50 Облачная синхронизация
  `<svg width="200" height="110" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg">
  <path d="M 64 74 H 138 C 149 74, 156 66, 156 56 C 156 46, 148 39, 138 39 C 135 26, 122 18, 108 20 C 96 21, 88 28, 84 36 C 72 35, 60 44, 60 56 C 60 66, 60 74, 64 74 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/>
  <g transform="translate(106,50)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite"/><path d="M -11 0 A 11 11 0 0 1 9 -6" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/><polygon points="11,-10 12,-2 5,-5" fill="#0284c7"/><path d="M 11 0 A 11 11 0 0 1 -9 6" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/><polygon points="-11,10 -12,2 -5,5" fill="#0284c7"/></g></g>
  <circle cx="92" cy="96" r="3" fill="#0ea5e9"><animate attributeName="cy" values="98; 78" dur="1.0s" begin="0s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="1.0s" begin="0s" repeatCount="indefinite"/></circle>
  <circle cx="106" cy="96" r="3" fill="#6366f1"><animate attributeName="cy" values="98; 78" dur="1.0s" begin="0.33s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="1.0s" begin="0.33s" repeatCount="indefinite"/></circle>
  <circle cx="120" cy="96" r="3" fill="#0ea5e9"><animate attributeName="cy" values="98; 78" dur="1.0s" begin="0.66s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="1.0s" begin="0.66s" repeatCount="indefinite"/></circle>
</svg>`,
];

function pickNextIndex(exclude: number): number {
  if (SVG_VAULT.length <= 1) return 0;
  let next = Math.floor(Math.random() * SVG_VAULT.length);
  if (next === exclude) {
    next = (next + 1) % SVG_VAULT.length;
  }
  return next;
}

interface SecretLoaderProps {
  /** Re-rolls a random animation every time `trigger` switches to `true` */
  trigger?: boolean;
  className?: string;
}

export const SecretLoader: React.FC<SecretLoaderProps> = ({
  trigger = true,
  className = "h-16 w-28",
}) => {
  const uid = useId().replace(/:/g, "_");
  const [index, setIndex] = useState<number>(() =>
    Math.floor(Math.random() * SVG_VAULT.length)
  );
  const prevTriggerRef = useRef<boolean>(trigger);

  useEffect(() => {
    if (trigger && !prevTriggerRef.current) {
      setIndex((prev) => pickNextIndex(prev));
    }
    prevTriggerRef.current = trigger;
  }, [trigger]);

  const scopedMarkup = useMemo(() => {
    const raw = SVG_VAULT[index] ?? SVG_VAULT[0];
    return raw
      .replace(/id="(a\d+_[a-zA-Z0-9_]+)"/g, `id="${uid}_$1"`)
      .replace(/href="#(a\d+_[a-zA-Z0-9_]+)"/g, `href="#${uid}_$1"`)
      .replace(/url\(#(a\d+_[a-zA-Z0-9_]+)\)/g, `url(#${uid}_$1)`);
  }, [index, uid]);

  return (
    <div
      className={`pointer-events-none flex select-none items-center justify-center overflow-hidden [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: scopedMarkup }}
    />
  );
};