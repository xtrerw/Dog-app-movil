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
      id: "road-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: [
        "match",
        ["get", "class"],
        [
          "path", // 人行道/步道/自行车道
          "pedestrian", // 步行街/行人区域
          "track", // 小路/土路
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
          ["motorway", "trunk"],
          "#d9c091",
          ["primary", "secondary"],
          "#e8d2a5",
          ["tertiary", "minor", "service"],
          "#eadbbc",
          ["path", "pedestrian", "track"],
          "#e7dcc4",
          "#eadbbc",
        ],
        "line-opacity": [
          "match",
          ["get", "class"],
          ["path", "pedestrian", "track"],
          0.62,
          0.82,
        ],
        "line-blur": 0.35,
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          [
            "match",
            ["get", "class"],
            "motorway",
            5,
            "trunk",
            4.7,
            "primary",
            4.2,
            "secondary",
            3.8,
            "tertiary",
            3.4,
            ["minor", "service"],
            3,
            ["path", "pedestrian", "track"],
            1.2,
            2.8,
          ],
          14,
          [
            "match",
            ["get", "class"],
            "motorway",
            14,
            "trunk",
            13,
            "primary",
            11.5,
            "secondary",
            10.2,
            "tertiary",
            8.8,
            ["minor", "service"],
            7.4,
            ["path", "pedestrian", "track"],
            2.4,
            7,
          ],
          18,
          [
            "match",
            ["get", "class"],
            "motorway",
            32,
            "trunk",
            29,
            "primary",
            25,
            "secondary",
            21,
            "tertiary",
            17,
            ["minor", "service"],
            13.5,
            ["path", "pedestrian", "track"],
            4.8,
            12,
          ],
        ],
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
          "path", // 人行道/步道/自行车道
          "pedestrian", // 步行街/行人区域
          "track", // 小路/土路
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
          "#f3d483",
          // 主要马路和次级马路
          ["primary", "secondary"],
          "#fff0bd",
          // 小马路、支路、服务道路
          ["tertiary", "minor", "service"],
          "#fff7dc",
          // 人行道、小路、土路
          ["path", "pedestrian", "track"],
          "#f4ebd2",
          "#fff7dc",
        ],
        "line-opacity": [
          "match",
          ["get", "class"],
          ["path", "pedestrian", "track"],
          0.72,
          0.98,
        ],
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          [
            "match",
            ["get", "class"],
            "motorway",
            3.4,
            "trunk",
            3.1,
            "primary",
            2.8,
            "secondary",
            2.5,
            "tertiary",
            2.2,
            ["minor", "service"],
            1.9,
            ["path", "pedestrian", "track"],
            0.6,
            1.7,
          ],
          14,
          [
            "match",
            ["get", "class"],
            "motorway",
            10.5,
            "trunk",
            9.5,
            "primary",
            8,
            "secondary",
            7,
            "tertiary",
            5.8,
            ["minor", "service"],
            4.8,
            ["path", "pedestrian", "track"],
            1.25,
            4.4,
          ],
          18,
          [
            "match",
            ["get", "class"],
            "motorway",
            26,
            "trunk",
            23,
            "primary",
            19.5,
            "secondary",
            16.2,
            "tertiary",
            12.8,
            ["minor", "service"],
            9.5,
            ["path", "pedestrian", "track"],
            2.8,
            8.5,
          ],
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

