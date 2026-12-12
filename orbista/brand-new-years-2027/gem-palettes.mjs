/*
 * ミリ神社 おみくじ用 宝石パレット
 * 14名分の鉱物カラーを、共通の丸ブリリアントカットに落とし込む。
 * crown / pavilion / girdle は濃淡6・6・5段階。table は天面の4色。
 */

import { diamondPalette } from "./gem-art.mjs";

export const gemPalettes = Object.freeze({
  "wolf-andalusite": {
    crown: [
      ["#fbfff8", "#e9f7e4", "#cfe9cf"],
      ["#f2fbef", "#d8efd8", "#b3d9b7"],
      ["#e2f2dd", "#c2e0c4", "#93c39c"],
      ["#cfe4c8", "#a8c9a5", "#7da882"],
      ["#b7cba9", "#8fa87f", "#6a7f56"],
      ["#9aa985", "#75815e", "#544b35"]
    ],
    pavilion: [
      ["#241d12", "#3f3a22", "#5d6b3d"],
      ["#2c2a18", "#4a4a28", "#6f7f48"],
      ["#33402a", "#556b3a", "#7fa05c"],
      ["#3f5a35", "#6b8f52", "#9fc47a"],
      ["#527a46", "#82b06a", "#b7d99a"],
      ["#6f9f5c", "#a3cc8a", "#d3edbd"]
    ],
    girdle: [
      ["#f8fff4", "#e3f5dd", "#c2e3c2"],
      ["#e6f5e0", "#c6e2c2", "#9fc49f"],
      ["#c2ddb9", "#9dbf96", "#7a9c73"],
      ["#96b58a", "#75956c", "#57744f"],
      ["#6f8a61", "#546b49", "#3d4a34"]
    ],
    halo: ["#d9f5cf", "#a8d99a", "#6f9f5c"],
    caustic: ["#ffffff", "#d9f5cf", "#c2e3c2"],
    fire: ["#a8d99a", "#d9f5cf", "#ffe9bf", "#c9a86b", "#7ae0ff", "#ffffff"],
    table: ["#f2fbef", "#d8efd8", "#a8c9a5", "#6f8a61"],
    rim: ["#ffffff", "#eef8e8", "#b7d9a8", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e3f5dd", "#a8d99a"],
    highlight: "#e9f7e4",
    tableShadow: "#1a2410",
    tableEdge: "#5f7a4f",
    culetDot: "#1a2410",
    motif: "flash",
    motifColors: ["#7a4a2a", "#c9a86b"],
    veil: { color: "#6f8a5c", opacity: 0.04 },
    cut: "cushion",
    cutLabel: "クッションカット"
  },

  "sparkle-diamond": diamondPalette,

  "devil-ruby": {
    crown: [
      ["#fff2f0", "#ffd2cc", "#ff9a94"],
      ["#ffe6e0", "#ffaea8", "#f2605c"],
      ["#ffccc4", "#ee4a4a", "#cf1f2f"],
      ["#f58a86", "#cf1f2f", "#9e1020"],
      ["#d95c5c", "#9e1020", "#6e0814"],
      ["#b03a40", "#6e0814", "#43040c"]
    ],
    pavilion: [
      ["#2a0408", "#560a14", "#8e1626"],
      ["#3a060c", "#6e101e", "#a81f30"],
      ["#4d0810", "#8a1628", "#c9283e"],
      ["#6e101e", "#b31f34", "#e84a5f"],
      ["#8e1626", "#d9283e", "#ff8a94"],
      ["#b31f34", "#f2505f", "#ffc2c4"]
    ],
    girdle: [
      ["#fff2f0", "#ffd2cc", "#ffaea8"],
      ["#ffe0da", "#ffb3ac", "#f4706a"],
      ["#f5a09a", "#e35c56", "#c9283e"],
      ["#d96a64", "#b82f38", "#8e1b28"],
      ["#a83a40", "#82202a", "#5e0f18"]
    ],
    halo: ["#ffc2bc", "#ff7a7a", "#c9283e"],
    caustic: ["#ffffff", "#ffc2bc", "#ff8a94"],
    fire: ["#ff4a4a", "#ff7a7a", "#ffb36b", "#ffe08a", "#ff5c9a", "#d95cff"],
    table: ["#ffd2cc", "#ff9a94", "#e84a5f", "#a81f30"],
    rim: ["#ffffff", "#ffe3e0", "#ff8a94", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#ffc2bc", "#ff8a94"],
    highlight: "#ffe3e0",
    tableShadow: "#2a0408",
    tableEdge: "#8e1626",
    culetDot: "#2a0408",
    cut: "oval",
    cutLabel: "オーバルカット"
  },

  "spessartine-garnet": {
    crown: [
      ["#fffaf0", "#ffedd2", "#ffd9a8"],
      ["#fff3dd", "#ffd9a8", "#ffbd73"],
      ["#ffe6c2", "#ffc27a", "#f79a3d"],
      ["#ffd09a", "#f79a3d", "#d96b16"],
      ["#e8a55c", "#c96b16", "#9e4a0a"],
      ["#c27a33", "#9e4a0a", "#6e2f05"]
    ],
    pavilion: [
      ["#2e1203", "#5e2a05", "#9e4a0a"],
      ["#3d1804", "#7a3a08", "#b85a10"],
      ["#542206", "#9e4a0a", "#d96b16"],
      ["#7a3a08", "#c96b16", "#f79a3d"],
      ["#9e4a0a", "#e8872e", "#ffbd73"],
      ["#c96b16", "#f7a94f", "#ffd9a8"]
    ],
    girdle: [
      ["#fff8ec", "#ffe8c8", "#ffd09a"],
      ["#ffedd2", "#ffc98f", "#f7a34f"],
      ["#ffd9a8", "#f7a34f", "#d96b16"],
      ["#e8a55c", "#c96b16", "#9e4a0a"],
      ["#b86a24", "#8e4208", "#5e2a05"]
    ],
    halo: ["#ffd9a8", "#ffb36b", "#e8872e"],
    caustic: ["#ffffff", "#ffe6c2", "#ffbd73"],
    fire: ["#ff6b3d", "#ff9a3d", "#ffd36b", "#ff7a5c", "#e85cff", "#7ad8ff"],
    table: ["#fff3dd", "#ffd9a8", "#f7a34f", "#c96b16"],
    rim: ["#ffffff", "#ffedd2", "#ffbd73", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#ffe8c8", "#ffbd73"],
    highlight: "#ffedd2",
    tableShadow: "#2e1203",
    tableEdge: "#9e4a0a",
    culetDot: "#2e1203",
    cut: "pear",
    cutLabel: "ペアシェイプ"
  },

  "strawberry-red-beryl": {
    crown: [
      ["#fff0f5", "#ffd6e3", "#ffb0c9"],
      ["#ffe4ec", "#ffb3cd", "#f47fa4"],
      ["#ffc9d9", "#f47fa4", "#e35f8a"],
      ["#f7a8c2", "#e85c8a", "#c92f63"],
      ["#d96a92", "#b82f5e", "#8e1b45"],
      ["#b04a70", "#8a1f45", "#5e0f2c"]
    ],
    pavilion: [
      ["#2a0512", "#560b28", "#8e1748"],
      ["#3a071a", "#6e1034", "#a81f5c"],
      ["#4d0a22", "#8a1748", "#c92f63"],
      ["#6e1034", "#b31f5e", "#e85c8a"],
      ["#8e1748", "#d92f63", "#ff9fbd"],
      ["#b31f5e", "#f26a96", "#ffd4e0"]
    ],
    girdle: [
      ["#fff0f5", "#ffd6e3", "#ffb0c9"],
      ["#ffdce8", "#ffb3cd", "#f47fa4"],
      ["#f7a8c2", "#e35f8a", "#c92f63"],
      ["#d96a92", "#b82f5e", "#8e1b45"],
      ["#a83a66", "#82204a", "#5e0f2c"]
    ],
    halo: ["#ffc9d9", "#ff7fa8", "#d92f63"],
    caustic: ["#ffffff", "#ffd4e0", "#ff9fbd"],
    fire: ["#ff4d7a", "#ff7a9e", "#ffb36b", "#ffe08a", "#ff9ad8", "#c96bff"],
    table: ["#ffdce8", "#ffb3cd", "#e85c8a", "#a81f5c"],
    rim: ["#ffffff", "#ffe4ec", "#ff9fbd", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#ffc9d9", "#ff9fbd"],
    highlight: "#ffe4ec",
    tableShadow: "#2a0512",
    tableEdge: "#8e1b45",
    culetDot: "#2a0512",
    cut: "emerald",
    cutLabel: "エメラルドカット"
  },

  "sea-yellow-diamond": {
    crown: [
      ["#fffdf0", "#fff7cf", "#ffef9e"],
      ["#fffbe0", "#ffef9e", "#ffe36b"],
      ["#fff5c2", "#ffe36b", "#f7cc2e"],
      ["#ffe9a8", "#f7cc2e", "#d9a814"],
      ["#e8c86b", "#c99a14", "#9e7508"],
      ["#c2a34f", "#9e7508", "#6e4f05"]
    ],
    pavilion: [
      ["#2e2403", "#5e4a05", "#9e7508"],
      ["#3d3004", "#7a5e08", "#b88a10"],
      ["#544006", "#9e7508", "#d9a814"],
      ["#7a5e08", "#c99a14", "#f7cc2e"],
      ["#9e7508", "#e8c83d", "#ffe36b"],
      ["#c99a14", "#f7dd6b", "#fff5c2"]
    ],
    girdle: [
      ["#fffdf0", "#fff7cf", "#ffe9a8"],
      ["#fffbe0", "#ffe36b", "#f7cc2e"],
      ["#ffe9a8", "#f7cc2e", "#d9a814"],
      ["#e8c86b", "#c99a14", "#9e7508"],
      ["#b89a3d", "#8e6e08", "#5e4a05"]
    ],
    halo: ["#fff5c2", "#ffe36b", "#f7cc2e"],
    stage: "#ffb347",
    caustic: ["#ffffff", "#fff5c2", "#ffe36b"],
    fire: ["#ffd23d", "#ffe98a", "#fff5c2", "#ff9a5c", "#7ad8ff", "#c96bff"],
    table: ["#fffbe0", "#ffef9e", "#f7cc2e", "#c99a14"],
    rim: ["#ffffff", "#fff7cf", "#ffe36b", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#fff7cf", "#ffe36b"],
    highlight: "#fff7cf",
    tableShadow: "#2e2403",
    tableEdge: "#9e7508",
    culetDot: "#2e2403",
    cut: "radiant",
    cutLabel: "ラディアントカット"
  },

  "jelly-larimar": {
    crown: [
      ["#f7ffff", "#e3f8ff", "#c2edf7"],
      ["#eafcff", "#c9f0fa", "#9fdfef"],
      ["#d4f5fb", "#a8e3f2", "#6fc9e0"],
      ["#b8e9f2", "#7fcfe3", "#4faec9"],
      ["#93d4e3", "#5fb0c9", "#3a8aa8"],
      ["#6fb8cc", "#3f8aa8", "#2a6680"]
    ],
    pavilion: [
      ["#0a3040", "#1a5060", "#2f7a8f"],
      ["#0f3a4d", "#246070", "#3f8aa0"],
      ["#124456", "#2f7a8f", "#4faec9"],
      ["#1a5060", "#3f8aa0", "#6fc9e0"],
      ["#246070", "#4faec9", "#9fdfef"],
      ["#2f7a8f", "#6fc9e0", "#d4f5fb"]
    ],
    girdle: [
      ["#f2ffff", "#d4f5fb", "#a8e3f2"],
      ["#dff8fc", "#b0e6f2", "#7fcfe3"],
      ["#b8e9f2", "#7fcfe3", "#4faec9"],
      ["#93d4e3", "#5fb0c9", "#3a8aa8"],
      ["#6fb8cc", "#3f8aa8", "#2a6680"]
    ],
    halo: ["#d4f5fb", "#9fdfef", "#5fb0c9"],
    caustic: ["#ffffff", "#d4f5fb", "#a8e3f2"],
    fire: ["#7ae0ff", "#a8f0ff", "#d4f5fb", "#7affc9", "#b79bff", "#ff9ad8"],
    table: ["#f2ffff", "#d9f5fb", "#a8e3f2", "#5fb0c9"],
    rim: ["#ffffff", "#e3f8ff", "#9fdfef", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e3f8ff", "#9fdfef"],
    highlight: "#e3f8ff",
    tableShadow: "#03202e",
    tableEdge: "#2a6680",
    culetDot: "#03202e",
    motif: "waves",
    motifColors: ["#ffffff", "#d4f5fb"],
    motifStrength: 1.35,
    veil: { color: "#7fcfe3", opacity: 0.12 },
    cut: "cabochon",
    shape: "oval",
    cutLabel: "オーバルカボション"
  },

  "paint-opal": {
    crown: [
      ["#eaf8ff", "#d4eef8", "#b0d4e3"],
      ["#e3f5fc", "#c9e6f5", "#a8cfe3"],
      ["#d4eef8", "#b8def2", "#8fc2de"],
      ["#c2e3f2", "#9cc9e3", "#7aa8c2"],
      ["#a8cfe3", "#7fa8bf", "#5a7f99"],
      ["#8fb8c9", "#5f8299", "#3f5f75"]
    ],
    pavilion: [
      ["#071a2e", "#123a52", "#1f5f75"],
      ["#0a223a", "#1a4a63", "#2f7590"],
      ["#0f2e4a", "#245f7a", "#3f8aa8"],
      ["#163f5e", "#2f7590", "#5fa8c2"],
      ["#1f5575", "#3f8aa8", "#7fc2d9"],
      ["#2f6f90", "#5fa8c2", "#a8e3f2"]
    ],
    girdle: [
      ["#f7ffff", "#e3f5fc", "#c2e3f2"],
      ["#eaf8ff", "#c9e6f5", "#9cc9e3"],
      ["#c2e3f2", "#8fc2d9", "#5f9ab8"],
      ["#8fb8c9", "#5f8299", "#3f5f75"],
      ["#6f9aad", "#4a7085", "#2f4f63"]
    ],
    halo: ["#b8e3ff", "#d9b8ff", "#7ae0d4"],
    caustic: ["#ffffff", "#d9f5ff", "#c2e3f2"],
    fire: ["#ff7ab8", "#ffd36b", "#7affc9", "#7ad8ff", "#b79bff", "#ff9ad8"],
    table: ["#dff2fc", "#b8def2", "#8fc2de", "#5f8299"],
    rim: ["#ffffff", "#e3f5fc", "#9cc9e3", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e3f5fc", "#9cc9e3"],
    highlight: "#e3f5fc",
    tableShadow: "#071a2e",
    tableEdge: "#3f5f75",
    culetDot: "#071a2e",
    motif: "opal",
    motifColors: ["#ff7ab8", "#ffd36b", "#7affc9", "#7ad8ff", "#b79bff"],
    motifStrength: 1.5,
    veil: { color: "#2f6f90", opacity: 0.1 },
    cut: "cabochon",
    shape: "oval",
    cutLabel: "オーバルカボション"
  },

  "turtle-jade": {
    crown: [
      ["#f7fff4", "#e3f7dc", "#c2ecc2"],
      ["#edfbe8", "#d4f2cc", "#a8e0a8"],
      ["#dcf5d4", "#b8e6b0", "#8ac98a"],
      ["#c2ecc2", "#93d493", "#6aad6a"],
      ["#9fd49f", "#6fad6f", "#4f8a4f"],
      ["#7fb87f", "#4f8a4f", "#356635"]
    ],
    pavilion: [
      ["#06260f", "#0f4a1f", "#1f7535"],
      ["#0a3014", "#14602a", "#2a8a45"],
      ["#0f3a1a", "#1f7535", "#3fa85a"],
      ["#14602a", "#2a8a45", "#5fc97a"],
      ["#1f7535", "#3fa85a", "#8ae0a0"],
      ["#2a8a45", "#5fc97a", "#c2f2c9"]
    ],
    girdle: [
      ["#f2fff0", "#dcf7d4", "#b8e6b0"],
      ["#e3f7dc", "#c2ecc2", "#93d493"],
      ["#c2ecc2", "#93d493", "#6aad6a"],
      ["#93d493", "#6aad6a", "#4f8a4f"],
      ["#6fad6f", "#4f8a4f", "#356635"]
    ],
    halo: ["#d4f5cc", "#a8e0a8", "#5fc97a"],
    caustic: ["#ffffff", "#e3f7dc", "#b8e6b0"],
    fire: ["#7affb0", "#b8ffd4", "#e3fff0", "#7ae0ff", "#d9ff7a", "#ffffff"],
    table: ["#edfbe8", "#d4f2cc", "#93d493", "#4f8a4f"],
    rim: ["#ffffff", "#e3f7dc", "#93d493", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e3f7dc", "#a8e0a8"],
    highlight: "#e3f7dc",
    tableShadow: "#06260f",
    tableEdge: "#356635",
    culetDot: "#06260f",
    motif: "clouds",
    motifColors: ["#ffffff", "#a8e0a8"],
    motifStrength: 1.15,
    veil: { color: "#3f8a5a", opacity: 0.12 },
    cut: "cabochon",
    shape: "round",
    cutLabel: "ラウンドカボション"
  },

  "multi-kunzite": {
    crown: [
      ["#fff7ff", "#f5e6ff", "#e6ccf7"],
      ["#faefff", "#e6ccf7", "#d4a8ed"],
      ["#f0dcfa", "#d4a8ed", "#b87ad9"],
      ["#e6c9f7", "#c98fe6", "#a85fc9"],
      ["#d4a8ed", "#b87ad9", "#8f3fa8"],
      ["#b88ad4", "#8f3fa8", "#6a2a80"]
    ],
    pavilion: [
      ["#2a0a3a", "#4d1466", "#7a2a99"],
      ["#3a0f4d", "#662080", "#993fb8"],
      ["#4d1466", "#7a2a99", "#b85fd4"],
      ["#662080", "#993fb8", "#d48ae6"],
      ["#7a2a99", "#b85fd4", "#e6b0f2"],
      ["#993fb8", "#d48ae6", "#f5dcff"]
    ],
    girdle: [
      ["#fff7ff", "#f5e6ff", "#e6ccf7"],
      ["#faefff", "#e6ccf7", "#d4a8ed"],
      ["#e6ccf7", "#c98fe6", "#a85fc9"],
      ["#d4a8ed", "#b87ad9", "#8f3fa8"],
      ["#b88ad4", "#8f3fa8", "#6a2a80"]
    ],
    halo: ["#f0dcfa", "#d4a8ed", "#b87ad9"],
    caustic: ["#ffffff", "#f5e6ff", "#e6ccf7"],
    fire: ["#d48aff", "#f0b8ff", "#ffd4f5", "#8fa8ff", "#7ae0ff", "#ffb8e6"],
    table: ["#faefff", "#e6ccf7", "#c98fe6", "#8f3fa8"],
    rim: ["#ffffff", "#f5e6ff", "#d4a8ed", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#f5e6ff", "#d4a8ed"],
    highlight: "#f5e6ff",
    tableShadow: "#2a0a3a",
    tableEdge: "#6a2a80",
    culetDot: "#2a0a3a",
    cut: "emerald",
    cutLabel: "エメラルドカット"
  },

  "beads-malachite": {
    crown: [
      ["#e3fbe9", "#b8f0d0", "#7fd9a8"],
      ["#c9f5d9", "#8fdfb0", "#5fc98a"],
      ["#a8ecc9", "#6fc99a", "#3fa875"],
      ["#7fd9a8", "#4fa87a", "#2f8058"],
      ["#5fb88a", "#2f8058", "#1a5c3d"],
      ["#3f9a70", "#1a5c3d", "#0a3d28"]
    ],
    pavilion: [
      ["#03261a", "#0a4a30", "#0f6e48"],
      ["#052e1f", "#0f5c3d", "#1a8058"],
      ["#083a28", "#146e4a", "#2f9a6e"],
      ["#0a4a30", "#1f8058", "#3fb88a"],
      ["#0f5c3d", "#2f9a6e", "#6fd9b0"],
      ["#146e4a", "#3fb88a", "#a8f0d0"]
    ],
    girdle: [
      ["#f2fff8", "#d4f7e3", "#a8ecc9"],
      ["#dffbe8", "#b0f0cc", "#7fd9a8"],
      ["#a8ecc9", "#6fc99a", "#3fa875"],
      ["#7fd9a8", "#4fa87a", "#2f8058"],
      ["#5fb88a", "#2f8058", "#1a5c3d"]
    ],
    halo: ["#c9f5d9", "#8fdfb0", "#3fb88a"],
    caustic: ["#ffffff", "#d4f7e3", "#a8ecc9"],
    fire: ["#7affb0", "#b8ffd4", "#e3fff0", "#7ae0ff", "#d9ff7a", "#ffffff"],
    table: ["#c9f5d9", "#8fdfb0", "#3fa875", "#1a5c3d"],
    rim: ["#ffffff", "#d4f7e3", "#4fa87a", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#a8ecc9", "#4fa87a"],
    highlight: "#d4f7e3",
    tableShadow: "#03261a",
    tableEdge: "#1a5c3d",
    culetDot: "#03261a",
    motif: "rings",
    motifColors: ["#06301f", "#c2ffd9"],
    motifStrength: 1.5,
    veil: { color: "#1a5c3d", opacity: 0.1 },
    cut: "sphere",
    cutLabel: "ビーズ（球）"
  },

  "angelite": {
    crown: [
      ["#f8faff", "#e9eef8", "#d6dfef"],
      ["#f2f5fc", "#dde5f3", "#c2d0e6"],
      ["#e9eef8", "#cfd9ec", "#aebfda"],
      ["#d6dfef", "#b8c8e0", "#93a8c8"],
      ["#c2d0e6", "#a0b4d0", "#7f96b8"],
      ["#aebfda", "#8fa3c2", "#6f84a8"]
    ],
    pavilion: [
      ["#1f2a3d", "#33465f", "#4f6583"],
      ["#26344a", "#3d5270", "#5f7896"],
      ["#2f4058", "#4f6583", "#728cab"],
      ["#3d5270", "#647f9e", "#93a8c8"],
      ["#4f6583", "#7f96b8", "#aebfda"],
      ["#647f9e", "#93a8c8", "#cfd9ec"]
    ],
    girdle: [
      ["#f8faff", "#e9eef8", "#d6dfef"],
      ["#eef2fb", "#d6dfef", "#b8c8e0"],
      ["#d6dfef", "#b8c8e0", "#93a8c8"],
      ["#b8c8e0", "#93a8c8", "#728cab"],
      ["#93a8c8", "#728cab", "#5f7896"]
    ],
    halo: ["#e9eef8", "#c2d0e6", "#8fa3c2"],
    caustic: ["#ffffff", "#e9eef8", "#d6dfef"],
    fire: ["#a8c2ff", "#d4e3ff", "#f5f9ff", "#b8e0ff", "#d9c2ff", "#ffffff"],
    table: ["#f2f5fc", "#dde5f3", "#b8c8e0", "#7f96b8"],
    rim: ["#ffffff", "#eef2fb", "#b8c8e0", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e9eef8", "#c2d0e6"],
    highlight: "#e9eef8",
    tableShadow: "#1f2a3d",
    tableEdge: "#6f84a8",
    culetDot: "#1f2a3d",
    motif: "clouds",
    motifColors: ["#ffffff", "#c2d6ec"],
    motifStrength: 1.8,
    veil: { color: "#8fa8c9", opacity: 0.26 },
    cut: "cabochon",
    shape: "oval",
    cutLabel: "オーバルカボション"
  },

  "ghost-pink-spinel": {
    crown: [
      ["#fff7fb", "#ffe6f2", "#ffcce3"],
      ["#ffeef7", "#ffcce3", "#ffa8cc"],
      ["#ffdceb", "#ffa8cc", "#f77ab0"],
      ["#f7b8d4", "#e85c96", "#c93f7a"],
      ["#e88fb5", "#c95c8a", "#a83f66"],
      ["#c96f96", "#a83f66", "#802a4a"]
    ],
    pavilion: [
      ["#2a0a1a", "#4d1430", "#7a2a4a"],
      ["#3a0f24", "#662040", "#993f66"],
      ["#4d1430", "#7a2a4a", "#b85c8a"],
      ["#662040", "#993f66", "#d48ab0"],
      ["#7a2a4a", "#b85c8a", "#e6b0cc"],
      ["#993f66", "#d48ab0", "#f5dcf0"]
    ],
    girdle: [
      ["#fff7fb", "#ffe6f2", "#ffcce3"],
      ["#ffeef7", "#ffcce3", "#ffa8cc"],
      ["#ffcce3", "#f7a8cc", "#e87ab0"],
      ["#e88fb5", "#c95c8a", "#a83f66"],
      ["#c96f96", "#a83f66", "#802a4a"]
    ],
    halo: ["#ffdceb", "#ffa8cc", "#e85c96"],
    caustic: ["#ffffff", "#ffe6f2", "#ffcce3"],
    fire: ["#ff7ab0", "#ffb8d4", "#ffd4e6", "#c98aff", "#7ae0ff", "#ffffff"],
    table: ["#ffeef7", "#ffcce3", "#f77ab0", "#c93f7a"],
    rim: ["#ffffff", "#ffe6f2", "#ffa8cc", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#ffe6f2", "#ffa8cc"],
    highlight: "#ffe6f2",
    tableShadow: "#2a0a1a",
    tableEdge: "#802a4a",
    culetDot: "#2a0a1a",
    motif: "clouds",
    motifColors: ["#ffffff", "#e6c2ff"],
    motifStrength: 1.1,
    veil: { color: "#c95c8a", opacity: 0.06 },
    cut: "cushion",
    cutLabel: "クッションカット"
  },

  "million-fluorite": {
    crown: [
      ["#f7f5ff", "#e6e0ff", "#ccc2f7"],
      ["#f0ecff", "#d4c9f7", "#b0a0ed"],
      ["#e3dbff", "#c2b0f0", "#9f80e0"],
      ["#d4c9f7", "#a88fe0", "#8060c9"],
      ["#b8a8e8", "#8f6fc9", "#6a4aa8"],
      ["#9f8ad4", "#6a4aa8", "#4a2f80"]
    ],
    pavilion: [
      ["#0a1a3a", "#14306a", "#1f4a8f"],
      ["#0f224a", "#1f3f80", "#2f5fa8"],
      ["#14306a", "#2f5fa8", "#4a8fc9"],
      ["#1f3f80", "#4a8fc9", "#6fc2e0"],
      ["#2f5fa8", "#6fc2e0", "#a8f0e0"],
      ["#4a8fc9", "#8fe0d4", "#d4fff0"]
    ],
    girdle: [
      ["#f7f5ff", "#e6e0ff", "#ccc2f7"],
      ["#f0ecff", "#d4c9f7", "#b0a0ed"],
      ["#d4c9f7", "#a88fe0", "#8060c9"],
      ["#a88fe0", "#8060c9", "#5f3fa0"],
      ["#8060c9", "#5f3fa0", "#3f2a70"]
    ],
    halo: ["#d4c9ff", "#8fe0d4", "#6a4aa8"],
    caustic: ["#ffffff", "#e6e0ff", "#b0a0ed"],
    fire: ["#8f7aff", "#b8a8ff", "#7affd4", "#7ae0ff", "#d9ff7a", "#ff9ad8"],
    table: ["#f0ecff", "#d4c9f7", "#a88fe0", "#6a4aa8"],
    rim: ["#ffffff", "#e6e0ff", "#b0a0ed", "#f5d49a", "#c99a4f"],
    culet: ["#ffffff", "#e6e0ff", "#b0a0ed"],
    highlight: "#e6e0ff",
    tableShadow: "#0a1a3a",
    tableEdge: "#4a2f80",
    culetDot: "#0a1a3a",
    motif: "bands",
    motifColors: ["#6a4aa8", "#7ae0d4"],
    motifStrength: 1.2,
    veil: { color: "#6a4aa8", opacity: 0.07 },
    cut: "emerald",
    cutLabel: "エメラルドカット"
  }
});

export function getGemPalette(id) {
  return gemPalettes[id] ?? diamondPalette;
}
