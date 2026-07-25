import type { StyleSpecification } from "@maplibre/maplibre-react-native";

export const ANIME_MAP_STYLE = {
  version: 8,
  name: "Dogo Dogo soft paseo map",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution: "OpenFreeMap / OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: {
        "background-color": "#fff9ec",
      },
    },
    {
      id: "landcover-soft",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      filter: [
        "match",
        ["get", "class"],
        ["grass", "wood", "scrub", "meadow", "farmland"],
        true,
        false,
      ],
      paint: {
        "fill-color": [
          "match",
          ["get", "class"],
          "wood",
          "#d5edc5",
          "scrub",
          "#def2c9",
          "farmland",
          "#f4ecc2",
          "#dff3d6",
        ],
        "fill-opacity": 0.78,
      },
    },
    {
      id: "parks",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: {
        "fill-color": "#d8f2cb",
        "fill-outline-color": "#add79c",
        "fill-opacity": 0.9,
      },
    },
    {
      id: "waterway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#a9dced",
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          1.4,
          16,
          5,
        ],
      },
    },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: {
        "fill-color": "#c9ecf5",
        "fill-outline-color": "#91c9d8",
      },
    },
    {
      id: "buildings",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13,
      paint: {
        "fill-color": "#f4dfcf",
        "fill-outline-color": "#e0bd9e",
        "fill-opacity": 0.78,
      },
    },
    {
      id: "roads-fill",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: [
        "match",
        ["get", "class"],
        [
          "path", // 人行道/步道/自行车道：当前不显示，需要时加入过滤列表
          "track", // 小路/土路：当前不显示，需要时加入过滤列表
          "motorway", // 高速
          "trunk", // 快速路/高等级主路
          "primary", // 主要马路
          "secondary", // 次级马路
          "tertiary", // 小马路/支路
          "minor", // 小路/社区道路
          "service", // 服务道路/停车场路/小区内部路
        ],
        true,
        false,
      ],
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": [
          "match",
          ["get", "class"],
          // 高速和快速路
          ["motorway", "trunk"],
          "#f1dfb7",
          // 主要马路和次级马路
          ["primary", "secondary"],
          "#f7edcf",
          // 其他已启用的小路、支路、服务道路
          "#fffaf0",
        ],
        "line-opacity": 0.8,
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          0.35,
          14,
          1.25,
          18,
          4,
        ],
      },
    },
    {
      id: "road-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 13,
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13,
          10,
          17,
          13,
        ],
        "text-letter-spacing": 0.02,
      },
      paint: {
        "text-color": "#806b43",
        "text-halo-color": "#fffaf0",
        "text-halo-width": 2,
      },
    },
    {
      id: "place-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      minzoom: 8,
      layout: {
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": [
          "interpolate",
          ["linear"],
          ["zoom"],
          8,
          12,
          14,
          18,
        ],
        "text-allow-overlap": false,
      },
      paint: {
        "text-color": "#6e5a3a",
        "text-halo-color": "#fffaf0",
        "text-halo-width": 2.5,
      },
    },
  ],
} as StyleSpecification;

