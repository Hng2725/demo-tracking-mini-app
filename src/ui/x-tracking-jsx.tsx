/**
 * X (Twitter) Account Tracking Dashboard — @PrivOSAI
 * Fetches live data via MCP x_sync_operation → Crawl API
 * Falls back to known public data if the API is unavailable.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';

// ── Privos SDK ───────────────────────────────────────────────────────────────
import { usePrivosApp } from '@privos/app-react';
import { useTheme } from './theme-provider';

// ── SVG Icon Components (Ant Design style paths) ─────────────────────────────
const Icon: React.FC<{ d: string; size?: number; color?: string; style?: React.CSSProperties }> = ({ d, size = 16, color = 'currentColor', style }) => (
  <svg viewBox="0 0 1024 1024" width={size} height={size} fill={color} style={style}>
    <path d={d} />
  </svg>
);

// Ant Design icon paths
const ICON_PATHS = {
  sync: 'M168 504.2c1-43.7 10-86.1 26.9-126 17.3-41 42.1-77.7 73.7-109.4S337 212.3 378 195c42.4-17.9 87.4-27 133.9-27s91.5 9.1 133.8 27c40.5 17.3 76.8 42.1 108.3 73.7 9.8 9.8 19.2 20.4 27.8 31.4l-60.2 47c-5.3 4.1-3.5 12.5 3 14.1l175.7 43c5 1.2 9.9-2.6 9.9-7.7l0.8-180.9c0-6.7-7.7-10.5-12.9-6.3l-56.4 44.1C765.8 155.1 646.2 92 511.8 92 282.7 92 96.3 275.6 92 googledocPageBreak504.2c0 3.2 2.7 5.8 6 5.8h60c3.3 0 6-2.6 6-5.8zm756 7.6h-60c-3.3 0-6 2.6-6 5.8-1 43.7-10 86.1-26.9 126-17.3 41-42.1 77.8-73.7 109.4S719.2 809.7 678 827c-42.4 17.9-87.4 27-133.9 27s-91.5-9.1-133.9-27c-40.5-17.3-76.8-42.1-108.3-73.7-9.8-9.8-19.2-20.4-27.8-31.4l60.2-47c5.3-4.1 3.5-12.5-3-14.1l-175.7-43c-5-1.2-9.9 2.6-9.9 7.7l-0.7 181c0 6.7 7.7 10.5 12.9 6.3l56.4-44.1C258.2 868.9 377.8 932 512.2 932c229.2 0 415.5-183.7 419.8-googledocPageBreak412c0-3.2-2.7-5.8-6-5.8z',
  team: 'M824 484c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8 0 61.8-25.4 117.7-66.2 157.8-20.8 20.4-45.4 36.4-72.8 47.4-28.3 11.4-58.4 17.2-89.4 17.2-31 0-61.1-5.8-89.4-17.2-27.4-11-52-27-72.8-47.4C316.4 601.7 291 545.8 291 484c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8 0 80.4 32.6 153.2 85.2 205.8 22.4 22.4 48.6 40.2 77.6 52.8 30 13 62 20.2 95.2 21.2V856H360c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h304c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8H551V763.8c33.2-1 65.2-8.2 95.2-21.2 29-12.6 55.2-30.4 77.6-52.8C776.4 637.2 824 564.4 824 484zM512 624c94.4 0 171-76.6 171-171V235c0-94.4-76.6-171-171-171s-171 76.6-171 171v218c0 94.4 76.6 171 171 171z',
  user: 'M858.5 763.6c-18.9-44.8-46.1-85-80.6-119.5-34.5-34.5-74.7-61.6-119.5-80.6-0.4-0.2-0.8-0.3-1.2-0.5C719.5 518 760 444.7 760 362c0-137-111-248-248-248S264 225 264 362c0 82.7 40.5 156 102.8 201.1-0.4 0.2-0.8 0.3-1.2 0.5-44.8 18.9-85 46.1-119.5 80.6-34.5 34.5-61.6 74.7-80.6 119.5C146.9 807.5 137 854 136 901.8c-0.1 4.5 3.5 8.2 8 8.2h60c4.4 0 7.9-3.5 8-7.8 2-77.2 33-149.5 87.8-204.3 56.7-56.7 132-87.9 212.2-87.9s155.5 31.2 212.2 87.9C int-54.8 54.8-85.8 127.1-87.8 204.3 0.1 4.3 3.6 7.8 8 7.8h60c4.5 0 8.1-3.7 8-8.2-1-47.8-10.9-94.3-29.5-138.2zM512 534c-45.9 0-89.1-17.9-121.6-50.4S340 407.9 340 362c0-45.9 17.9-89.1 50.4-121.6S458.1 190 504 190h16c45.9 0 89.1 17.9 121.6 50.4S692 316.1 692 362c0 45.9-17.9 89.1-50.4 121.6S557.9 534 512 534z',
  link: 'M574.1 280.6c-8.8-8.8-19.6-14.4-31.4-16.4-11.8-2-24 0-35 5.6L380.5 332c-16.8 8.8-28.8 24-33.6 42.4s-2 37.6 6.8 54.4L280.6 502c-8.8 8.8-8.8 23.2 0 32s23.2 8.8 32 0l73.2-73.2c16.8 8.8 36 11.2 54.4 6.8 18.4-4.8 33.6-16.8 42.4-33.6l62.4-127.2c5.6-11.2 7.6-23.2 5.6-35-2.4-12-8-22.8-16.4-31.2zM512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64z',
  file: 'M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.2c0-8.5-3.4-16.6-9.4-22.6zM790.2 326H602V137.8L790.2 326zM232 888V136h302v216c0 23.2 18.8 42 42 42h216v494H232z',
  eye: 'M942.2 486.2C847.4 286.5 704.1 186 512 186c-192.2 0-335.4 100.5-430.2 300.3-7.7 16.2-7.7 35.2 0 51.5C176.6 737.5 319.9 838 512 838c192.2 0 335.4-100.5 430.2-300.3 7.7-16.2 7.7-35.2 0-51.5zM512 766c-161.3 0-279.4-81.8-362.7-254C232.6 339.8 350.7 258 512 258c161.3 0 279.4 81.8 362.7 254C791.5 684.2 673.4 766 512 766zm-4-430c-97.2 0-176 78.8-176 176s78.8 176 176 176 176-78.8 176-176-78.8-176-176-176zm0 288c-61.9 0-112-50.1-112-112s50.1-112 112-112 112 50.1 112 112-50.1 112-112 112z',
  heart: 'M923 283.6c-13.4-31.1-32.6-59.2-56.9-83.5-24.3-24.3-52.3-43.5-83.2-57-32-13.9-65.8-20.9-100.6-20.9-25 0-49.3 4.7-72.3 14-23 9.3-43.9 22.7-62 39.8L512 212l-36-36c-18.1-17.1-38.9-30.5-62-39.8-23-9.3-47.3-14-72.3-14-34.8 0-68.6 7-100.6 20.9-30.9 13.5-58.9 32.7-83.2 57-24.4 24.3-43.5 52.4-57 83.5-13.9 32-20.9 65.8-20.9 100.6 0 34.8 7 68.7 20.9 100.7 13.4 31.1 32.6 59.1 56.9 83.4l344 344c6.2 6.2 16.4 6.2 22.6 0l344-344c24.4-24.3 43.5-52.3 57-83.4 13.9-32 20.9-65.9 20.9-100.7 0-34.8-7-68.6-20.9-100.6z',
  retweet: 'M136 552h63.6c4.4 0 8-3.6 8-8V288h492.2L556.4 451.4c-6.2 6.2-6.2 16.4 0 22.6l22.6 22.6c6.2 6.2 16.4 6.2 22.6 0L768 330.2V288l0 0 0-73.6c0-8.8-10.6-13.2-16.8-7L601.6 357.2c-6.2 6.2-16.4 6.2-22.6 0L556.4 334.6c-6.2-6.2-6.2-16.4 0-22.6L699.6 168.8H207.6c-4.4 0-8 3.6-8 8v368c0 4.4-3.6 8-8 8H136c-4.4 0-8 3.6-8 8v12c0 4.4 3.6 8 8 8z M888 472h-63.6c-4.4 0-8 3.6-8 8v256H324.2l143.4-163.4c6.2-6.2 6.2-16.4 0-22.6l-22.6-22.6c-6.2-6.2-16.4-6.2-22.6 0L256 693.8V736l0 0 0 73.6c0 8.8 10.6 13.2 16.8 7l149.6-149.8c6.2-6.2 16.4-6.2 22.6 0l22.6 22.6c6.2 6.2 6.2 16.4 0 22.6L324.4 855.2h492c4.4 0 8-3.6 8-8V480c0-4.4 3.6-8 8-8h55.6c4.4 0 8-3.6 8-8v-12c0-4.4-3.6-8-8-8z',
  comment: 'M573 421c-23.1 0-41 17.9-41 40s17.9 40 41 40c21.1 0 39-17.9 39-40s-17.9-40-39-40zm-280 0c-23.1 0-41 17.9-41 40s17.9 40 41 40c21.1 0 39-17.9 39-40s-17.9-40-39-40z M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm210.5 612.4C670 733.8 594.3 762 512 762c-82.3 0-158-28.2-210.5-85.6-11.6-12.8-2-33.2 14.8-33.2h49.2c5 0 9.8 2.2 13 6.2C416.8 695.8 461.2 718 512 718s95.2-22.2 133.5-68.6c3.2-4 8-6.2 13-6.2h49.2c16.8 0 26.4 20.4 14.8 33.2z',
  chart: 'M888 792H200V168c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v688c0 4.4 3.6 8 8 8h752c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm-600-80h56c4.4 0 8-3.6 8-8V560c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v144c0 4.4 3.6 8 8 8zm152 0h56c4.4 0 8-3.6 8-8V384c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v320c0 4.4 3.6 8 8 8zm152 0h56c4.4 0 8-3.6 8-8V462c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v242c0 4.4 3.6 8 8 8zm152 0h56c4.4 0 8-3.6 8-8V304c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v400c0 4.4 3.6 8 8 8z',
  calendar: 'M880 184H712v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H384v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zM184 392V256h128v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h256v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h128v136H184z',
  trophy: 'M868 160h-92v-40c0-4.4-3.6-8-8-8H256c-4.4 0-8 3.6-8 8v40h-92c-17.7 0-32 14.3-32 32v116c0 81.6 60.6 149.2 139.4 160.4 21.8 74.4 72.6 135 139.2 170.2L368 804h-48c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h308c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8h-48l-34.6-165.4c66.6-35.2 117.4-95.8 139.2-170.2C761.4 457.2 822 389.6 822 308V192c0-17.7-14.3-32-32-32zM204 308V240h44v170.4c-25.6-16.4-44-46.8-44-102.4zm616 0c0 55.6-18.4 86-44 102.4V240h44v68z',
  idCard: 'M928 160H96c-17.7 0-32 14.3-32 32v640c0 17.7 14.3 32 32 32h832c17.7 0 32-14.3 32-32V192c0-17.7-14.3-32-32-32zm-40 632H136V232h752v560zM610.3 476h123.4c6.7 0 10.2-7.9 5.6-12.8L633.5 345.6c-3.2-3.4-8.6-3.6-12-0.4l-52.6 48.8c-3.6 3.4-3.8 9-0.4 12.6l41.8 69.4zM373.2 605h277.6c4.4 0 8-3.6 8-8v-36c0-4.4-3.6-8-8-8H373.2c-4.4 0-8 3.6-8 8v36c0 4.4 3.6 8 8 8zm0-132h277.6c4.4 0 8-3.6 8-8v-36c0-4.4-3.6-8-8-8H373.2c-4.4 0-8 3.6-8 8v36c0 4.4 3.6 8 8 8z',
  check: 'M912 190h-69.9c-9.8 0-19.1 4.5-25.1 12.2L404.7 724.5 207 474c-6.1-7.7-15.3-12.2-25.1-12.2H112c-6.7 0-10.4 7.7-6.3 12.9l273.9 347c12.8 16.4 37.5 16.4 50.3 0l488.4-618.9c4.1-5.1 0.4-12.8-6.3-12.8z',
  info: 'M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm32 664c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V456c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v272zm-32-344c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48z',
  warning: 'M955.7 856l-416-720c-6.2-10.7-16.9-16-27.7-16s-21.6 5.3-27.7 16l-416 720C56 877.4 71.4 904 96 904h832c24.6 0 40-26.6 27.7-48zM480 416c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v184c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V416zm32 352c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48z',
  posts: 'M904 512h-56c-4.4 0-8 3.6-8 8v320H184V184h320c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8H144c-17.7 0-32 14.3-32 32v736c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V520c0-4.4-3.6-8-8-8z',
  followers: 'M678.3 642.4c24.2-13 51.9-20.4 81.4-20.4h0.1c3 0 4.4-3.6 2.2-5.6C713.6 573 676.4 541.2 633.6 521c-1.2-0.6-2.6-0.8-3.8-0.4-39.2 16.2-82.2 25.2-127.8 25.2s-88.6-9-127.8-25.2c-1.2-0.4-2.6-0.2-3.8 0.4C296.8 557.8 240 629 240 712v50c0 4.4 3.6 8 8 8h424c1.4 0 2.8-0.4 4-1.2l2.3-1.4zM502 564c97 0 175.8-78.8 175.8-175.8S599 212.4 502 212.4s-175.8 78.8-175.8 175.8S405 564 502 564z M830 566c-69.5 0-126 56.5-126 126s56.5 126 126 126 126-56.5 126-126-56.5-126-126-126zm62 138h-50v50c0 4.4-3.6 8-8 8h-8c-4.4 0-8-3.6-8-8v-50h-50c-4.4 0-8-3.6-8-8v-8c0-4.4 3.6-8 8-8h50v-50c0-4.4 3.6-8 8-8h8c4.4 0 8 3.6 8 8v50h50c4.4 0 8 3.6 8 8v8c0 4.4-3.6 8-8 8z',
  following: 'M858.5 763.6c-18.9-44.8-46.1-85-80.6-119.5-34.5-34.5-74.7-61.6-119.5-80.6-0.4-0.2-0.8-0.3-1.2-0.5C719.5 518 760 444.7 760 362c0-137-111-248-248-248S264 225 264 362c0 82.7 40.5 156 102.8 201.1-0.4 0.2-0.8 0.3-1.2 0.5-44.8 18.9-85 46.1-119.5 80.6-34.5 34.5-61.6 74.7-80.6 119.5C146.9 807.5 137 854 136 901.8c-0.1 4.5 3.5 8.2 8 8.2h60c4.4 0 7.9-3.5 8-7.8 2-77.2 33-149.5 87.8-204.3 56.7-56.7 132-87.9 212.2-87.9s155.5 31.2 212.2 87.9c54.8 54.8 85.8 127.1 87.8 204.3 0.1 4.3 3.6 7.8 8 7.8h60c4.5 0 8.1-3.7 8-8.2-1-47.8-10.9-94.3-29.5-138.2zM512 534c-45.9 0-89.1-17.9-121.6-50.4S340 407.9 340 362c0-45.9 17.9-89.1 50.4-121.6S458.1 190 504 190h16c45.9 0 89.1 17.9 121.6 50.4S692 316.1 692 362c0 45.9-17.9 89.1-50.4 121.6S557.9 534 512 534z',
};

// Simple icon wrapper components
const IconSync: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
  </svg>
);
const IconUsers: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconUserPlus: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
  </svg>
);
const IconFileText: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
  </svg>
);
const IconHash: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /><line x1="10" y1="3" x2="8" y2="21" /><line x1="16" y1="3" x2="14" y2="21" />
  </svg>
);
const IconEye: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
  </svg>
);
const IconHeart: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
  </svg>
);
const IconRepeat: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);
const IconMessageCircle: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);
const IconBarChart: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" />
  </svg>
);
const IconActivity: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);
const IconAward: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
  </svg>
);
const IconCalendar: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 16} height={p.size || 16} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const IconCheckCircle: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);
const IconAlertCircle: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
const IconLoader: React.FC<{ size?: number; color?: string }> = (p) => (
  <svg viewBox="0 0 24 24" width={p.size || 14} height={p.size || 14} fill="none" stroke={p.color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
    <line x1="12" y1="2" x2="12" y2="6" /><line x1="12" y1="18" x2="12" y2="22" /><line x1="4.93" y1="4.93" x2="7.76" y2="7.76" /><line x1="16.24" y1="16.24" x2="19.07" y2="19.07" /><line x1="2" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="22" y2="12" /><line x1="4.93" y1="19.07" x2="7.76" y2="16.24" /><line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
  </svg>
);

// ── Types ─────────────────────────────────────────────────────────────────────
interface TweetMetrics {
  views: number;
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
}

interface Tweet {
  post_id: string;
  text: string;
  posted_at: string;
  metrics: TweetMetrics;
}

interface XAccountStats {
  id: string;
  username: string;
  displayName: string;
  description: string;
  avatarUrl: string;
  verified: boolean;
  followers: number;
  following: number;
  totalPosts: number;
  rawTweets: Tweet[];
  topTweets: Tweet[];
  lastUpdated: string;
  apiSource: 'live' | 'fallback';
}

// ── Known real data for fallbacks ─────────────────────────────────────────────
const FALLBACKS: Record<string, Omit<XAccountStats, 'rawTweets' | 'topTweets' | 'lastUpdated' | 'apiSource'>> = {
  PrivOSAI: {
    id: '2013181170511482880',
    username: 'PrivOSAI',
    displayName: 'PrivOS',
    description: 'The Intuitive Virtual Workspace Where Teams & AI Agents Collaborate',
    avatarUrl: 'https://pbs.twimg.com/profile_images/2013183029779288065/GlhEZQnx_400x400.jpg',
    verified: true,
    followers: 24,
    following: 40,
    totalPosts: 154,
  },
  '0xMetavault': {
    id: '1234567890',
    username: '0xMetavault',
    displayName: 'Steve 0x',
    description: 'Building an AI Operating System for Enterprise',
    avatarUrl: 'https://pbs.twimg.com/profile_images/2037485149974306816/OXRyigkg_400x400.jpg',
    verified: false,
    followers: 0,
    following: 0,
    totalPosts: 0,
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function getLsKey(username: string) {
  return `x_tracking_stats_${username}`;
}

function saveToLocalStorage(username: string, stats: XAccountStats) {
  try { localStorage.setItem(getLsKey(username), JSON.stringify(stats)); } catch (e) { }
}

function loadFromLocalStorage(username: string): XAccountStats | null {
  try {
    const raw = localStorage.getItem(getLsKey(username));
    if (raw) return JSON.parse(raw);
  } catch (e) { }
  return null;
}

function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString('vi-VN');
}

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function sumMetrics(tweets: Tweet[], range: 'today' | '7days') {
  const now = new Date();
  const msInDay = 24 * 60 * 60 * 1000;
  const filtered = tweets.filter((t) => {
    const d = new Date(t.posted_at);
    if (range === 'today') return isToday(t.posted_at);
    return (now.getTime() - d.getTime()) <= 7 * msInDay;
  });
  return {
    posts: filtered.length,
    views: filtered.reduce((s, t) => s + (t.metrics.views || 0), 0),
    reactions: filtered.reduce((s, t) => s + t.metrics.likes + t.metrics.retweets + t.metrics.quotes, 0),
    comments: filtered.reduce((s, t) => s + t.metrics.replies, 0),
  };
}

// ── Timeout wrapper — prevents hanging when WS is disconnected ────────────────
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}: timeout after ${ms}ms`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

// ── Design Tokens ─────────────────────────────────────────────────────────────
const tokens = {
  // Surfaces
  bgPage: 'var(--xt-bg-page, #f8fafc)',
  bgCard: 'var(--xt-bg-card, #ffffff)',
  bgCardHover: 'var(--xt-bg-card-hover, #f1f5f9)',
  bgSubtle: 'var(--xt-bg-subtle, #f1f5f9)',
  // Borders
  border: 'var(--xt-border, #e2e8f0)',
  borderLight: 'var(--xt-border-light, #f1f5f9)',
  // Text
  textPrimary: 'var(--xt-text-primary, #0f172a)',
  textSecondary: 'var(--xt-text-secondary, #475569)',
  textMuted: 'var(--xt-text-muted, #94a3b8)',
  // Accent
  accent: '#2563eb',
  accentLight: '#dbeafe',
  accentText: '#1d4ed8',
  // Status
  success: '#16a34a',
  successBg: '#f0fdf4',
  warning: '#d97706',
  warningBg: '#fffbeb',
  error: '#dc2626',
  errorBg: '#fef2f2',
  // Metric accents
  metricBlue: '#3b82f6',
  metricIndigo: '#6366f1',
  metricPink: '#ec4899',
  metricGreen: '#10b981',
  metricOrange: '#f59e0b',
  // Radius
  radius: '12px',
  radiusSm: '8px',
  radiusXs: '6px',
  // Shadow
  shadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
  shadowMd: '0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -1px rgba(0,0,0,0.04)',
  shadowLg: '0 10px 15px -3px rgba(0,0,0,0.07), 0 4px 6px -2px rgba(0,0,0,0.04)',
};

// ── StatCard ──────────────────────────────────────────────────────────────────
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  sub?: string;
  accent: string;
}
const StatCard: React.FC<StatCardProps> = ({ icon, label, value, sub, accent }) => {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: tokens.bgCard,
        border: `1px solid ${hov ? accent : tokens.border}`,
        borderRadius: tokens.radius,
        padding: '20px',
        position: 'relative',
        transition: 'all 0.2s ease',
        boxShadow: hov ? tokens.shadowMd : tokens.shadow,
        cursor: 'default',
      }}
    >
      <div style={{
        width: 36, height: 36, borderRadius: tokens.radiusSm,
        background: `${accent}12`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', marginBottom: 12, color: accent,
      }}>
        {icon}
      </div>
      <div style={{ fontSize: 11, fontWeight: 600, color: tokens.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: tokens.textPrimary, lineHeight: 1.1, marginBottom: sub ? 4 : 0 }}>
        {typeof value === 'number' ? fmt(value) : value}
      </div>
      {sub && <div style={{ fontSize: 11, color: tokens.textMuted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
};

// ── HorizontalBarChart ────────────────────────────────────────────────────────
const HorizontalBarChart: React.FC<{
  data: { label: string; value: number; accent: string }[];
  max: number;
}> = ({ data, max }) => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 16,
      padding: '20px 0',
      width: '100%',
      maxWidth: 420,
      margin: '0 auto',
    }}>
      {data.map((item) => {
        const widthPct = Math.max((item.value / Math.max(max, 1)) * 100, 2);
        return (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: tokens.textSecondary }}>{item.label}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: tokens.textPrimary }}>{fmt(item.value)}</span>
            </div>
            <div style={{
              width: '100%',
              height: 24,
              background: tokens.bgSubtle,
              borderRadius: 6,
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${widthPct}%`,
                height: '100%',
                background: item.accent,
                transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                borderRadius: 6,
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── TweetCard ─────────────────────────────────────────────────────────────────
const TweetCard: React.FC<{ tweet: Tweet; rank: number }> = ({ tweet, rank }) => {
  const [hov, setHov] = useState(false);
  const posted = new Date(tweet.posted_at);
  const medalColors = ['#f59e0b', '#94a3b8', '#b45309'];
  const medalColor = medalColors[rank] || tokens.textMuted;

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? tokens.bgCardHover : tokens.bgCard,
        border: `1px solid ${tokens.border}`,
        borderRadius: tokens.radiusSm,
        padding: '14px 16px',
        marginBottom: 8,
        transition: 'all 0.15s ease',
        cursor: 'default',
      }}
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{
          width: 26, height: 26, borderRadius: '50%',
          background: `${medalColor}18`,
          border: `2px solid ${medalColor}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 800, color: medalColor, flexShrink: 0,
        }}>
          {rank + 1}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 13, color: tokens.textPrimary, lineHeight: 1.6, marginBottom: 8,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {tweet.text}
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { icon: <IconEye size={13} />, val: tweet.metrics.views, color: tokens.metricIndigo },
              { icon: <IconHeart size={13} />, val: tweet.metrics.likes, color: tokens.metricPink },
              { icon: <IconRepeat size={13} />, val: tweet.metrics.retweets, color: tokens.metricGreen },
              { icon: <IconMessageCircle size={13} />, val: tweet.metrics.replies, color: tokens.metricBlue },
            ].map(({ icon, val, color }, i) => (
              <span key={i} style={{ fontSize: 12, color: tokens.textMuted, display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ color }}>{icon}</span> {fmt(val)}
              </span>
            ))}
            <span style={{ fontSize: 11, color: tokens.textMuted, marginLeft: 'auto' }}>
              {posted.toLocaleDateString('vi-VN')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
export default function XTrackingJSX() {
  const app = usePrivosApp();
  const { resolved: theme, mode, setMode } = useTheme();
  const isDark = theme === 'dark';

  const [selectedAccount, setSelectedAccount] = useState<string>('PrivOSAI');

  // Cache stats per account in memory during the session
  const [accountStatsMap, setAccountStatsMap] = useState<Record<string, XAccountStats>>({});

  const stats: XAccountStats = accountStatsMap[selectedAccount] || {
    ...FALLBACKS[selectedAccount],
    rawTweets: [],
    topTweets: [],
    lastUpdated: new Date().toLocaleTimeString('vi-VN'),
    apiSource: 'fallback',
  };
  const [timeRange, setTimeRange] = useState<'today' | '7days'>('today');

  const currentMetrics = React.useMemo(() => {
    if (!stats) return { posts: 0, views: 0, reactions: 0, comments: 0 };
    return sumMetrics(stats.rawTweets, timeRange);
  }, [stats, timeRange]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Fetch from X API via MCP backend (with 8s timeout) ──
  const fetchFromApi = useCallback(async () => {
    setLoading(true);
    setError('');

    const now = new Date().toLocaleTimeString('vi-VN');
    const TIMEOUT_MS = 10_000;

    try {
      // 1. Start sync task
      let startResult: any = await withTimeout(
        app.callServerTool({
          name: 'x_sync_operation',
          arguments: {
            operation: 'startSync',
            params: { username: selectedAccount },
          }
        }),
        TIMEOUT_MS,
        'startSync',
      );

      // Extract from MCP tool response format if needed
      if (startResult && startResult.content && startResult.content[0] && startResult.content[0].text) {
        try { startResult = JSON.parse(startResult.content[0].text); } catch (e) { }
      }

      const taskId = startResult?.taskId;
      if (!taskId) throw new Error("No taskId returned");

      // 2. Poll checkSync until completed
      let syncData = null;
      let attempts = 0;
      while (attempts < 360) { // Max 30 mins for Crawl API
        await new Promise(r => setTimeout(r, 5000));
        attempts++;
        let checkResult: any = await withTimeout(
          app.callServerTool({
            name: 'x_sync_operation',
            arguments: {
              operation: 'checkSync',
              params: { username: selectedAccount, taskId },
            }
          }),
          TIMEOUT_MS,
          'checkSync',
        );

        if (checkResult && checkResult.content && checkResult.content[0] && checkResult.content[0].text) {
          try { checkResult = JSON.parse(checkResult.content[0].text); } catch (e) { }
        }

        if (checkResult.status === 'COMPLETED') {
          syncData = checkResult;
          break;
        } else if (checkResult.status === 'FAILED') {
          throw new Error("Task failed on server");
        }
      }

      if (!syncData) throw new Error("Sync timed out sau 30 phút chờ máy chủ Crawl");

      const userRaw = syncData.user || {};
      const tweetsRaw = syncData.tweets || [];
      const tweets = Array.isArray(tweetsRaw) ? tweetsRaw : [];

      const fb = FALLBACKS[selectedAccount];
      setAccountStatsMap((prevMap) => {
        const prev = prevMap[selectedAccount];
        const next: XAccountStats = {
          id: userRaw.id ?? fb.id,
          username: userRaw.username ?? fb.username,
          displayName: userRaw.name ?? fb.displayName,
          description: userRaw.description ?? fb.description,
          avatarUrl: prev?.avatarUrl ?? fb.avatarUrl,
          verified: userRaw.verified ?? fb.verified,
          followers: userRaw.public_metrics?.followers_count ?? fb.followers,
          following: userRaw.public_metrics?.following_count ?? fb.following,
          totalPosts: userRaw.public_metrics?.tweet_count ?? fb.totalPosts,
          rawTweets: tweets,
          topTweets: [...tweets].sort((a, b) => b.metrics.views - a.metrics.views).slice(0, 5),
          lastUpdated: now,
          apiSource: 'live' as const,
        };
        return { ...prevMap, [selectedAccount]: next };
      });
      setError('');
    } catch (err: any) {
      console.warn('[X Tracking] Live API unavailable, keeping fallback data.', err);
      setAccountStatsMap((prevMap) => {
        const prev = prevMap[selectedAccount];
        if (!prev) return prevMap;
        return { ...prevMap, [selectedAccount]: { ...prev, lastUpdated: now } };
      });
      setError('Không thể kết nối X API hoặc timeout — hiển thị dữ liệu hồ sơ công khai. ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  }, [app, selectedAccount]);

  // Auto-refresh every 60s (disabled by default)
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (autoRefresh) {
      intervalRef.current = setInterval(fetchFromApi, 60_000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [autoRefresh, fetchFromApi]);

  // ── Dynamic theme-aware tokens ──────────────────────────────────────────────
  const t = {
    bgPage: isDark ? '#0b1120' : '#f8fafc',
    bgCard: isDark ? '#131c2e' : '#ffffff',
    bgCardHover: isDark ? '#1a2540' : '#f8fafc',
    bgSubtle: isDark ? '#1a2540' : '#f1f5f9',
    bgInput: isDark ? '#1a2540' : '#f1f5f9',
    border: isDark ? '#1e293b' : '#e2e8f0',
    borderLight: isDark ? '#1e293b' : '#f1f5f9',
    textPrimary: isDark ? '#f1f5f9' : '#0f172a',
    textSecondary: isDark ? '#94a3b8' : '#475569',
    textMuted: isDark ? '#64748b' : '#94a3b8',
    accent: '#2563eb',
    accentLight: isDark ? '#1e3a5f' : '#dbeafe',
    shadow: isDark ? '0 1px 3px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
    shadowMd: isDark ? '0 4px 12px rgba(0,0,0,0.4)' : '0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -1px rgba(0,0,0,0.04)',
  };

  // ── Styles ──────────────────────────────────────────────────────────────────
  const root: React.CSSProperties = {
    minHeight: '100vh',
    background: t.bgPage,
    fontFamily: "'Inter', 'Segoe UI', -apple-system, sans-serif",
    color: t.textPrimary,
  };

  const wrap: React.CSSProperties = { maxWidth: 1060, margin: '0 auto', padding: '0 20px' };
  const card: React.CSSProperties = {
    background: t.bgCard, border: `1px solid ${t.border}`,
    borderRadius: 12, padding: 24, marginBottom: 16,
    boxShadow: t.shadow,
  };
  const sectionLabel: React.CSSProperties = {
    fontSize: 13, fontWeight: 600, color: t.textSecondary,
    marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8,
  };

  // ── Theme Toggle Inline ─────────────────────────────────────────────────────
  const themeOptions: { value: 'auto' | 'light' | 'dark'; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  return (
    <div style={root}>
      {/* ── Top Nav Bar ────────────────────────────────────────────────── */}
      <div style={{
        background: t.bgCard,
        borderBottom: `1px solid ${t.border}`,
        padding: '0 20px',
        position: 'sticky', top: 0, zIndex: 10,
        boxShadow: t.shadow,
      }}>
        <div style={{ maxWidth: 1060, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: isDark ? '#1e293b' : '#f1f5f9',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 900, color: t.textPrimary,
            }}>
              𝕏
            </div>
            <span style={{ fontSize: 15, fontWeight: 700, color: t.textPrimary, letterSpacing: '-0.01em' }}>
              Account Tracker
            </span>
            <span style={{
              fontSize: 11, fontWeight: 600, color: t.accent,
              background: t.accentLight,
              padding: '2px 8px', borderRadius: 4,
            }}>
              @{stats?.username || selectedAccount}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {stats && (
              <span style={{
                fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 600,
                background: stats.apiSource === 'live' ? (isDark ? '#052e16' : '#f0fdf4') : (isDark ? '#422006' : '#fffbeb'),
                border: `1px solid ${stats.apiSource === 'live' ? '#16a34a' : '#d97706'}`,
                color: stats.apiSource === 'live' ? '#16a34a' : '#d97706',
                display: 'flex', alignItems: 'center', gap: 5,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: stats.apiSource === 'live' ? '#16a34a' : '#d97706' }} />
                {stats.apiSource === 'live' ? 'Live' : 'Cached'}
              </span>
            )}
            {/* Theme Toggle */}
            <div style={{ display: 'inline-flex', border: `1px solid ${t.border}`, borderRadius: 6, overflow: 'hidden' }}>
              {themeOptions.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setMode(o.value)}
                  style={{
                    background: mode === o.value ? t.accent : t.bgCard,
                    border: 'none',
                    color: mode === o.value ? '#fff' : t.textMuted,
                    padding: '4px 10px',
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: 'pointer',
                    borderRight: `1px solid ${t.border}`,
                    transition: 'all 0.15s',
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ ...wrap, paddingTop: 24, paddingBottom: 40 }}>

        {/* ── Action bar ─────────────────────────────────────────────────── */}
        <div style={{
          display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap',
          alignItems: 'center',
        }}>
          {/* Account Switcher */}
          <div style={{ position: 'relative' }}>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              style={{
                padding: '9px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                background: t.bgCard, border: `1px solid ${t.border}`, color: t.textPrimary,
                appearance: 'none', WebkitAppearance: 'none', paddingRight: 32, outline: 'none'
              }}
            >
              <option value="PrivOSAI">@PrivOSAI</option>
              <option value="0xMetavault">@0xMetavault</option>
            </select>
            <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={t.textSecondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
            </div>
          </div>

          <button
            id="x-refresh-now-btn"
            onClick={fetchFromApi}
            disabled={loading}
            style={{
              padding: '9px 20px',
              background: loading ? t.bgSubtle : t.accent,
              border: 'none', borderRadius: 8, color: loading ? t.textMuted : '#fff',
              fontWeight: 600, fontSize: 13, cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: 7,
            }}
          >
            {loading ? <IconLoader size={14} /> : <IconSync size={14} />}
            {loading ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu'}
          </button>
          <button
            id="x-auto-refresh-btn"
            onClick={() => setAutoRefresh(v => !v)}
            style={{
              padding: '9px 16px', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer',
              background: autoRefresh ? t.accentLight : 'transparent',
              border: `1px solid ${autoRefresh ? t.accent : t.border}`,
              color: autoRefresh ? t.accent : t.textSecondary, transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <IconSync size={13} color={autoRefresh ? t.accent : t.textMuted} />
            {autoRefresh ? 'Auto: Bật (60s)' : 'Tự động'}
          </button>
          <span style={{ fontSize: 12, color: t.textMuted, marginLeft: 'auto' }}>
            Cập nhật: {stats?.lastUpdated}
          </span>
        </div>

        {/* ── Error banner ───────────────────────────────────────────────── */}
        {error && (
          <div style={{
            background: isDark ? '#2d1b1b' : '#fef2f2',
            border: `1px solid ${isDark ? '#5c2929' : '#fecaca'}`,
            borderRadius: 8, padding: '12px 16px', marginBottom: 16,
            color: isDark ? '#fca5a5' : '#dc2626', fontSize: 13, lineHeight: 1.6,
            display: 'flex', alignItems: 'flex-start', gap: 8,
          }}>
            <IconAlertCircle size={16} color={isDark ? '#fca5a5' : '#dc2626'} />
            <span>{error}</span>
          </div>
        )}

        {/* ── Loading indicator (inline, dashboard stays visible) ──────── */}
        {loading && (
          <div style={{
            background: isDark ? '#0c1d36' : '#eff6ff',
            border: `1px solid ${isDark ? '#1e3a5f' : '#bfdbfe'}`,
            borderRadius: 8, padding: '12px 16px', marginBottom: 16,
            color: isDark ? '#93c5fd' : '#2563eb', fontSize: 13, textAlign: 'center',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <IconLoader size={14} />
            Vui lòng chờ… (có thể mất từ 1 - 20 phút tùy tốc độ máy chủ)
          </div>
        )}

        {/* ── Dashboard (always visible — uses fallback data on mount) ─── */}
        {stats && (
          <>
            {/* Profile card */}
            <div style={{
              ...card,
              display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap',
            }}>
              <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
                <div style={{
                  width: '100%', height: '100%', borderRadius: '50%',
                  background: t.bgSubtle, border: `3px solid ${t.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, fontWeight: 700, color: t.textSecondary,
                  position: 'absolute', top: 0, left: 0,
                }}>
                  {stats.displayName.charAt(0).toUpperCase()}
                </div>
                {stats.avatarUrl && (
                  <img
                    src={stats.avatarUrl}
                    alt={`@${stats.username} avatar`}
                    style={{
                      width: '100%', height: '100%', borderRadius: '50%',
                      objectFit: 'cover', position: 'absolute', top: 0, left: 0,
                    }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: t.textPrimary }}>{stats.displayName}</span>
                  {stats.verified && (
                    <span style={{
                      background: isDark ? '#0c2d48' : '#eff6ff',
                      border: `1px solid ${isDark ? '#1e4976' : '#bfdbfe'}`,
                      borderRadius: 20, padding: '2px 8px', fontSize: 11,
                      color: '#2563eb', fontWeight: 600,
                      display: 'flex', alignItems: 'center', gap: 3,
                    }}>
                      <IconCheckCircle size={11} color="#2563eb" /> Verified
                    </span>
                  )}
                  <span style={{ fontSize: 14, color: t.textMuted }}>@{stats.username}</span>
                </div>
                <div style={{ fontSize: 13, color: t.textSecondary, lineHeight: 1.5 }}>{stats.description}</div>
              </div>
              <div style={{ display: 'flex', gap: 28, flexShrink: 0 }}>
                {[
                  { label: 'Followers', value: stats.followers, color: tokens.metricBlue },
                  { label: 'Following', value: stats.following, color: tokens.metricIndigo },
                  { label: 'Bài viết', value: stats.totalPosts, color: tokens.metricGreen },
                ].map(item => (
                  <div key={item.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: item.color }}>{fmt(item.value)}</div>
                    <div style={{ fontSize: 11, color: t.textMuted, marginTop: 2, fontWeight: 500 }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section: Core KPIs */}
            <div style={sectionLabel}>
              <IconBarChart size={15} color={t.textSecondary} /> Chỉ số tổng quan tài khoản
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12, marginBottom: 24,
            }}>
              <StatCard icon={<IconUsers size={18} />} label="Followers" value={stats.followers} accent={tokens.metricBlue} />
              <StatCard icon={<IconUserPlus size={18} />} label="Following" value={stats.following} accent={tokens.metricIndigo} />
              <StatCard icon={<IconFileText size={18} />} label="Tổng bài viết" value={stats.totalPosts} accent={tokens.metricGreen} />
              <StatCard icon={<IconHash size={18} />} label="User ID" value={stats.id.length > 10 ? stats.id.slice(0, 12) + '…' : stats.id} accent={tokens.metricOrange} />
            </div>

            {/* Section: Period metrics */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ ...sectionLabel, marginBottom: 0 }}>
                <IconCalendar size={15} color={t.textSecondary} />
                Hoạt động {timeRange === 'today' ? `hôm nay (${new Date().toLocaleDateString('vi-VN')})` : '7 ngày qua'}
              </div>
              <select
                value={timeRange}
                onChange={e => setTimeRange(e.target.value as any)}
                style={{
                  background: t.bgInput, color: t.textPrimary, border: `1px solid ${t.border}`,
                  borderRadius: 6, padding: '5px 10px', fontSize: 12, outline: 'none', cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                <option value="today">Hôm nay</option>
                <option value="7days">7 ngày qua</option>
              </select>
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12, marginBottom: 24,
            }}>
              <StatCard
                icon={<IconFileText size={18} />}
                label="Bài viết"
                value={currentMetrics.posts}
                accent={tokens.metricOrange}
              />
              <StatCard
                icon={<IconEye size={18} />}
                label="Lượt xem"
                value={currentMetrics.views}
                accent={tokens.metricIndigo}
              />
              <StatCard
                icon={<IconHeart size={18} />}
                label="Reactions"
                value={currentMetrics.reactions}
                sub="like + RT + quote"
                accent={tokens.metricPink}
              />
              <StatCard
                icon={<IconMessageCircle size={18} />}
                label="Comments"
                value={currentMetrics.comments}
                sub="replies"
                accent={tokens.metricGreen}
              />
            </div>

            {/* Two-column: engagement + top tweets */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>

              {/* Engagement breakdown */}
              <div style={card}>
                <div style={sectionLabel}>
                  <IconActivity size={15} color={t.textSecondary} /> Phân tích engagement
                </div>
                <>
                  <HorizontalBarChart
                    data={[
                      { label: 'Views', value: currentMetrics.views, accent: tokens.metricIndigo },
                      { label: 'Reactions', value: currentMetrics.reactions, accent: tokens.metricPink },
                      { label: 'Comments', value: currentMetrics.comments, accent: tokens.metricGreen },
                    ]}
                    max={Math.max(currentMetrics.views, currentMetrics.reactions, currentMetrics.comments, 1)}
                  />
                  {currentMetrics.posts > 0 && (
                    <div style={{ fontSize: 12, color: t.textMuted, marginTop: 12, textAlign: 'right' }}>
                      TB views/bài: {fmt(Math.round(currentMetrics.views / currentMetrics.posts))}
                    </div>
                  )}
                </>
              </div>

              {/* Account summary */}
              <div style={card}>
                <div style={sectionLabel}>
                  <IconBarChart size={15} color={t.textSecondary} /> Tóm tắt tài khoản
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {[
                    { label: 'Tên hiển thị', value: stats.displayName, color: t.textPrimary },
                    { label: 'Username', value: '@' + stats.username, color: tokens.metricBlue },
                    { label: 'Followers', value: fmt(stats.followers), color: tokens.metricBlue },
                    { label: 'Following', value: fmt(stats.following), color: tokens.metricIndigo },
                    { label: 'Tổng bài viết', value: fmt(stats.totalPosts), color: tokens.metricGreen },
                    { label: 'Trạng thái', value: stats.verified ? 'Verified' : 'Chưa xác minh', color: stats.verified ? '#2563eb' : t.textMuted },
                    { label: 'Nguồn dữ liệu', value: stats.apiSource === 'live' ? 'Roxane' : 'Hồ sơ công khai', color: stats.apiSource === 'live' ? '#16a34a' : '#d97706' },
                  ].map((row, i) => (
                    <div key={row.label} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      borderBottom: i < 6 ? `1px solid ${t.borderLight}` : 'none',
                      padding: '10px 0',
                    }}>
                      <span style={{ fontSize: 13, color: t.textMuted, fontWeight: 500 }}>{row.label}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: row.color, display: 'flex', alignItems: 'center', gap: 4 }}>
                        {row.label === 'Trạng thái' && stats.verified && <IconCheckCircle size={13} color="#2563eb" />}
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Tweets */}
            {stats.topTweets.length > 0 && (
              <div style={card}>
                <div style={sectionLabel}>
                  <IconAward size={15} color={t.textSecondary} /> Top 5 bài viết (theo lượt xem)
                </div>
                {stats.topTweets.map((tweet, i) => (
                  <TweetCard key={tweet.post_id} tweet={tweet} rank={i} />
                ))}
              </div>
            )}

          </>
        )}
      </div>

      {/* Global styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        button:not(:disabled):hover { filter: brightness(1.05); }
        button:active:not(:disabled) { transform: scale(0.98); }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        select option { background: inherit; color: inherit; }
      `}</style>
    </div>
  );
}
