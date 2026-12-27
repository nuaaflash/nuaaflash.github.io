/* Santa Bomber — mission constants and the eight chimneys of Mistletoe Hollow. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});

  SB.DATA = {
    CHIMNEY_Y: 12.8,
    MIN_ALT: 17,
    MAX_ALT: 44,
    START_ALT: 27,
    START_Z: -168,
    START_X: -5,
    ROUND_TIME: 100,
    TIME_BONUS_PER_HIT: 2,
    TIME_SCORE: 20,
    COMPLETE_BONUS: 500,
    BOOST_SPEED: 31,
    CRUISE_SPEED: 23,
    DROP_COOLDOWN: 0.5,
    HIT_RADIUS: 2.2,
    GRAVITY: 24,
    BOUNDARY_R: 210,
  };

  SB.TARGET_DEFS = [
    {
      id: 'snowman', name: '雪人小屋', en: 'SNOWMAN COTTAGE', style: 'snowman',
      x: 5, z: -68, accent: '#9ed8ff', note: '雪人也在等礼物',
    },
    {
      id: 'pine', name: '松果小屋', en: 'PINE LODGE', style: 'pine',
      x: 52, z: -43, accent: '#f3c16a', note: '松针与热可可的香气',
    },
    {
      id: 'candy', name: '糖果屋', en: 'CANDY HOUSE', style: 'candy',
      x: 75, z: 4, accent: '#ff9fb0', note: '整条街最甜的烟囱',
    },
    {
      id: 'post', name: '钟楼邮局', en: 'CLOCKTOWER POST', style: 'post',
      x: 58, z: 52, accent: '#ffd889', note: '最后一批平安夜信件',
    },
    {
      id: 'workshop', name: '蓝顶工坊', en: 'FROST WORKSHOP', style: 'workshop',
      x: 18, z: 77, accent: '#8fd3ff', note: '玩具还差最后一件',
    },
    {
      id: 'crimson', name: '红顶木屋', en: 'CRIMSON COTTAGE', style: 'crimson',
      x: -30, z: 65, accent: '#ff8e78', note: '壁炉里的火正旺',
    },
    {
      id: 'gingerbread', name: '姜饼屋', en: 'GINGERBREAD HOUSE', style: 'gingerbread',
      x: -53, z: 28, accent: '#ffbf7a', note: '刚出炉的姜饼香',
    },
    {
      id: 'aurora', name: '极光庄园', en: 'AURORA MANOR', style: 'aurora',
      x: -57, z: -44, accent: '#c9a9ff', note: '屋顶上能看见极光',
    },
  ];

  SB.AMBIENT_HOUSES = [
    { x: -90, z: 4, style: 'crimson', scale: 0.8, seed: 11 },
    { x: -96, z: 76, style: 'workshop', scale: 0.82, seed: 12 },
    { x: -58, z: 98, style: 'gingerbread', scale: 0.8, seed: 13 },
    { x: -4, z: 109, style: 'pine', scale: 0.86, seed: 14 },
    { x: 49, z: 103, style: 'candy', scale: 0.8, seed: 15 },
    { x: 99, z: 61, style: 'aurora', scale: 0.8, seed: 16 },
    { x: 103, z: 12, style: 'crimson', scale: 0.78, seed: 17 },
    { x: 95, z: -38, style: 'snowman', scale: 0.8, seed: 18 },
    { x: 84, z: -86, style: 'workshop', scale: 0.82, seed: 19 },
    { x: 38, z: -103, style: 'pine', scale: 0.78, seed: 20 },
    { x: -43, z: -103, style: 'gingerbread', scale: 0.8, seed: 21 },
    { x: -80, z: -88, style: 'crimson', scale: 0.8, seed: 22 },
    { x: -105, z: -38, style: 'snowman', scale: 0.78, seed: 23 },
  ];

  SB.POND = { x: -86, z: 43, rx: 20, rz: 13.5 };
  SB.PLAZA_R = 17.5;
  SB.RING_R = 46;
  SB.ROAD_ENTRANCE = [
    { x: -1, z: -195 }, { x: -1, z: -176 }, { x: -2, z: -156 }, { x: -4, z: -140 },
    { x: -7, z: -126 }, { x: -11, z: -112 }, { x: -15, z: -96 }, { x: -19, z: -80 },
    { x: -22, z: -62 }, { x: -23.5, z: -48 }, { x: -22.5, z: -40 },
  ];
  SB.ARCH = { x: -7, z: -126 };
})();
