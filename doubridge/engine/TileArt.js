import { GameGlobal } from './ns.js';
(function () {
  'use strict';

  // 每格使用 32 × 32 的像素画，显示大小由关卡决定。
  const unit = 32;
  const terrains = new WeakMap();
  const sprites = new Map();
  const surfaces = new WeakMap();
  const worlds = {
    angkor_wat: {
      stone: ['#101e28', '#20343b', '#325055', '#4b7170', '#689184', '#98b59a'],
      earth: ['#543332', '#774534', '#915435', '#a7663e', '#bc7e49'],
      floor: ['#131726', '#201e2b', '#312735'],
      trim: ['#254332', '#467032', '#82a83c', '#bfce59'],
    },
    bavaria: {
      stone: ['#151127', '#2b2141', '#423561', '#625083', '#856ba1', '#b69abb'],
      earth: ['#512638', '#713543', '#914451', '#ae6059', '#cb805e'],
      floor: ['#100f20', '#211931', '#332240'],
      trim: ['#45253d', '#89344e', '#d34d68', '#ff9b7c'],
    },
    tibet: {
      stone: ['#162b52', '#235887', '#3685b5', '#5cb9d0', '#9ee4e9', '#eefefc'],
      earth: ['#314266', '#44587c', '#597092', '#748aa9', '#94a8c6'],
      floor: ['#101835', '#18294a', '#223c61'],
      trim: ['#4680ab', '#89cfe4', '#bdedf5', '#f8ffff'],
    },
    mine: {
      stone: ['#170f20', '#2a1c30', '#423044', '#634554', '#8b6060', '#b97a64'],
      earth: ['#60222c', '#843328', '#a44828', '#c15b2b', '#e37c3b'],
      floor: ['#190f1d', '#2d1522', '#491e26'],
      trim: ['#6f1923', '#ca3020', '#ff7e1e', '#ffe45b'],
    },
  };

  function surface(width = unit, height = unit) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    surfaces.set(ctx, canvas);
    return ctx;
  }

  function brush(ctx) {
    return (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
  }

  // 同一坐标总是得到相同的纹理，切换镜头或挖土时不会重新随机。
  function sequence(col, row) {
    let state = ((col + 1) * 7919 ^ (row + 7) * 104729) >>> 0;
    return n => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) % n;
    };
  }

  function brick(rect, x, y, w, h, colors, random) {
    const [outline, deep, shade, base, light, edge] = colors;
    rect(x, y, w, h, outline);
    rect(x + 1, y + 1, w - 2, h - 2, deep);
    rect(x + 1, y + 1, w - 3, h - 4, shade);
    rect(x + 2, y + 1, w - 5, h - 6, base);
    rect(x + 2, y + 1, w - 5, 2, light);
    rect(x + 2, y + 1, 4 + random(w - 9), 1, edge);
    rect(x + 1, y + 2, 1, h - 7, light);
    rect(x + 3, y + h - 3, w - 6, 1, shade);
    for (let n = 0; n < w / 5; n++) {
      const a = x + 3 + random(w - 7);
      const b = y + 4 + random(h - 9);
      rect(a, b, 1 + random(3), 1 + random(2), random(3) ? shade : light);
    }
    if (random(3) === 0) {
      const crack = x + 4 + random(w - 9);
      rect(crack, y + 1, 2, 3, shade);
      rect(crack + 1, y + 1, 1, 2, deep);
      rect(crack - 1, y + 4, 2, 1, shade);
    }
  }

  function wall(rect, theme, random, exposed, world) {
    const { stone, trim } = theme;
    if (random(7) === 0) {
      brick(rect, 0, 0, 32, 32, stone, random);
      // 石墙中嵌入磨损的菱形浮雕。
      for (let i = 0; i < 10; i++) {
        const w = 2 + 2 * i;
        rect(15 - i, 5 + i, w, 1, stone[2]);
        rect(15 - i, 24 - i, w, 1, stone[4]);
        if (i >= 3) {
          rect(18 - i, 5 + i, w - 6, 1, stone[3]);
          rect(18 - i, 24 - i, w - 6, 1, stone[2]);
        }
      }
      rect(14, 12, 4, 6, stone[1]);
      rect(13, 13, 6, 4, stone[1]);
      rect(14, 13, 4, 3, trim[1]);
      rect(15, 13, 2, 1, trim[3]);
    } else {
      const join = random(2) * 16;
      brick(rect, 0, join, 32, 16, stone, random);
      const split = 12 + random(9);
      brick(rect, 0, 16 - join, split, 16, stone, random);
      brick(rect, split, 16 - join, 32 - split, 16, stone, random);
    }

    if (!exposed && random(5)) return;
    const ice = world === 'tibet';
    const lava = world === 'mine';
    rect(0, 0, 32, 4, trim[0]);
    for (let x = 0; x < 32; x += 4) {
      const h = 2 + random(3);
      rect(x, 0, 4, h + 1, trim[0]);
      rect(x, 0, 4, h, trim[1]);
      rect(x, 0, 4, h - 1, trim[2]);
      rect(x, 0, 3, 1, trim[3]);
      if (random(4)) continue;
      const length = 4 + random(14);
      rect(x + 1, h, 2, length, trim[0]);
      rect(x + 1, h - 1, 1, length, trim[2]);
      if (ice || lava) {
        rect(x, h - 2, 3, 4, trim[2]);
        rect(x + 1, h - 2, 1, 3 + random(length - 2), trim[3]);
      } else {
        for (let i = 0; i < length - 1; i += 4) {
          const leaf = (i / 4) % 2 ? x + 1 : x;
          rect(leaf, h + i, 3, 2, trim[1]);
          rect(leaf, h + i, 2, 1, trim[2]);
        }
      }
    }
  }

  function ground(rect, theme, random, dirt) {
    const colors = dirt ? theme.earth : theme.floor;
    rect(0, 0, unit, unit, colors[dirt ? 2 : 1]);
    // 土层中的碎石与隧道底部的细砾使用不同的密度。
    for (let i = 0; i < (dirt ? 19 : 9); i++) {
      const x = 1 + random(26);
      const y = 1 + random(28);
      const w = 1 + random(4);
      if (dirt && i < 5) {
        rect(x, y + 1, w + 2, 2, colors[1]);
        rect(x + 1, y + 2, w, 2, colors[1]);
        rect(x + 1, y, w, 2, colors[3]);
        rect(x + 1, y, 1 + random(w), 1, colors[4]);
      } else {
        rect(x, y, w, random(2) + 1, colors[random(2) ? (dirt ? 1 : 0) : colors.length - 1]);
      }
    }
  }

  // 灯座只安在不影响行走的墙面，每个区域取一处，避免密集成排。
  function lamps(grid) {
    const positions = [];
    for (let row = 2; row < grid.length - 1; row += 5) {
      for (let col = 2; col < grid[row].length - 2; col += 7) {
        const random = sequence(col, row);
        const start = random(20);
        for (let i = 0; i < 20; i++) {
          const cell = (i + start) % 20;
          const x = col + cell % 5;
          const y = row + Math.floor(cell / 5);
          if (x >= grid[row].length - 1 || y >= grid.length - 1) continue;
          if (grid[y][x] !== '#' || grid[y + 1][x] === '#') continue;
          positions.push({ x, y });
          break;
        }
      }
    }
    return positions;
  }

  function torch(rect, blue, frame) {
    const edge = blue ? '#319ddb' : '#ff621d';
    const core = blue ? '#74ecff' : '#ffc026';
    rect(11, 17, 10, 8, '#181624');
    rect(13, 20, 6, 7, '#362332');
    rect(14, 22, 4, 4, '#c58346');
    rect(9, 16, 14, 4, '#231524');
    rect(10, 17, 12, 1, '#ffc872');
    rect(11, 15, 10, 2, '#ffdb90');
    rect(11, 11, 10, 4, edge);
    rect(13, 8, 6, 4, edge);
    rect(14 + frame, 5, 2, 5, edge);
    rect(18, 10 - frame, 2, 3, edge);
    rect(12, 12, 8, 3, core);
    rect(14, 9, 4, 6, core);
    rect(15 + frame, 7, 1, 5, core);
    rect(14, 13, 4, 3, '#ffffd0');
    rect(15, 11, 2, 2, '#ffffd0');
    rect(11, 7 - frame, 1, 2, core);
    rect(19 - frame, 3, 1, 1, core);
  }

  function terrain(level, world) {
    const { grid } = level;
    let map = terrains.get(grid);
    if (!map || map.world !== world) {
      const ctx = surface(grid[0].length * unit, grid.length * unit);
      map = { world, ctx, rect: brush(ctx), keys: [], lamps: lamps(grid) };
      terrains.set(grid, map);
    }
    const theme = worlds[world];
    const { ctx, rect, keys } = map;
    const kind = tile => tile === '#' ? 2 : tile === '.' ? 1 : 0;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const id = y * grid[y].length + x;
        const tile = kind(grid[y][x]);
        const above = kind((grid[y - 1] == null ? undefined : grid[y - 1][x]));
        const below = kind((grid[y + 1] == null ? undefined : grid[y + 1][x]));
        const left = kind(grid[y][x - 1]);
        const right = kind(grid[y][x + 1]);
        // 缓存本格及四邻的材质编号。挖开土层时，只重绘发生变化的接缝。
        const key = tile + 4 * above + 16 * below + 64 * left + 256 * right;
        if (keys[id] === key) continue;
        keys[id] = key;
        const random = sequence(x, y);
        ctx.setTransform(1, 0, 0, 1, x * unit, y * unit);
        if (tile === 2) {
          wall(rect, theme, random, above !== 2, world);
          continue;
        }
        ground(rect, theme, random, tile === 1);
        if (tile === 1) {
          if (!above) rect(0, 0, 32, 2, theme.earth[3]);
          if (!below) rect(0, 29, 32, 3, theme.earth[0]);
          if (!left) rect(0, 0, 2, 32, theme.earth[3]);
          if (!right) rect(30, 0, 2, 32, theme.earth[1]);
        }
        if (above > tile) {
          rect(0, 0, 32, 7, '#100c2333');
          rect(0, 0, 32, 3, '#100c235c');
        }
        if (left > tile) rect(0, 0, 3, 32, '#100c233f');
        if (right > tile) rect(30, 0, 2, 32, '#100c2328');
        if (below > tile) rect(0, 30, 32, 2, '#100c2328');
      }
    }
    return map;
  }

  // 字符画中的句点留空，轮廓使用深紫黑色。
  function stamp(rect, x, y, colors, lines) {
    const palette = { ...colors, '#': '#120f21', W: '#fffdee' };
    lines.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        const color = palette[line[col]];
        if (color) rect(x + col, y + row, 1, 1, color);
      }
    });
  }

  const gold = { b: '#813928', o: '#d87024', g: '#ffb52a', y: '#ffed87' };

  function player(rect, facing) {
    const colors = {
      ...gold, h: '#563029', s: '#c87143', p: '#ffb766', t: '#ffda98',
      r: '#b91f38', R: '#ff4b37', a: '#0b4663', c: '#15849b', C: '#52d8cb',
    };
    stamp(rect, 3, 1, colors, [
      '.........########.........',
      '.......##yyyyyyyy##.......',
      '......#yygggggggggg#......',
      '.....#yggggggggggggo#.....',
      '.....#yggggggggggggo#.....',
      '....#yggoooooooooooob#....',
      '....#bbbbrrrrrrrrbbbb#....',
      '..##g#rrrrrRRRRrrrrr#o##..',
      '.#gyyygggggggggggggggggo#.',
      '#yyyyyygggggggggggggggggo#',
      '#gggggoooooooooooooooooob#',
      '.##bbb##################..',
      '...##hhhhhssppppppppps#...',
      '....#hhhhpsptttttttttp#...',
      '....#hhpsppp##ptttt##p#...',
      '....#hhsptpp##ptttt##p#...',
      '.....#hhsspppppttttpp#....',
      '....###hhspppppppppps#....',
      '..##oob#rrrsssssssrr#.....',
      '..#ggob#rRRRRRRRRRr#......',
      '..#gbbb#cCrRRRRRrCcg#.....',
      '..#gogo#ccCorrrCocca#.....',
      '..#boob#acccgoogccap#.....',
      '..#bbb#ppahhhhhhhhap#.....',
      '...###ptp#hbbygbbb#s#.....',
      '.....#ss#aaa#aaaah##......',
      '......##aaah#haaah#.......',
      '.......#hhh##hhhhhh#......',
      '......#bboob##bbooob#.....',
      '......######.########.....',
    ]);
    if (facing === 'down') {
      rect(15, 15, 9, 2, colors.t);
      rect(14, 16, 2, 2, '#120f21');
      rect(19, 16, 2, 2, '#120f21');
    } else if (facing === 'up') {
      rect(8, 13, 17, 6, colors.h);
      rect(9, 18, 15, 2, colors.h);
      rect(9, 13, 15, 1, '#391f2a');
      rect(8, 15, 2, 2, colors.p);
      rect(23, 15, 2, 2, colors.p);
      rect(11, 16, 2, 3, '#432332');
      rect(19, 17, 1, 3, '#432332');
      rect(8, 20, 15, 2, colors.R);
      rect(9, 21, 13, 7, '#120f21');
      rect(10, 22, 11, 5, colors.b);
      rect(10, 22, 11, 2, colors.o);
      rect(14, 23, 3, 2, colors.g);
      rect(7, 20, 2, 4, colors.c);
      rect(10, 20, 2, 2, colors.b);
      rect(19, 20, 2, 2, colors.b);
      rect(13, 24, 5, 1, colors.h);
      rect(14, 24, 3, 1, colors.g);
    }
  }

  function diamond(rect) {
    stamp(rect, 3, 6, {
      a: '#164dc2', b: '#0b87cf', c: '#09beda', d: '#34efd9', e: '#99ffef',
    }, [
      '......eeeeeeeeeeeeee......',
      '.....eWWWWWddddddeWWe.....',
      '....eWWWWeedddddddeWWe....',
      '...eWWWeeeecccccccdeede...',
      '..eWWdeeeedcccccccdeedde..',
      '.eWdeeeeedcccccccccdeeede.',
      'eWdeeeeedddddddddddddeeeee',
      'eeeWWWWWWWeeeeeeeeeedddddc',
      '.edddcccddeeeeeedddccbbbc.',
      '..edddcccdddddddddccbbbc..',
      '...edddbccdddddddccbbbc...',
      '....edddbccdddddccbbbc....',
      '.....eccbbccdddccbbbc.....',
      '......eccbbcccccbbbc......',
      '.......ecbbcccccbbc.......',
      '........dcbbcccbbc........',
      '.........dcbbcbac.........',
      '..........dcbcac..........',
      '...........dbac...........',
      '............dc............',
    ]);
  }

  function snake(rect) {
    stamp(rect, 2, 5, {
      r: '#9d183a', R: '#fe3642', f: '#ff7954', o: '#ffac34', y: '#ffea7c',
    }, [
      '...............#########....',
      '.............##ffRRRRRrr#...',
      '............#ffRRRRRRRRRr#..',
      '...........#ffRRRRRRRRRRRr#.',
      '...........#fRRR##RRRRR##r#.',
      '...........#RRRRyo#RRR#oyr#.',
      '...........#rRRRyo#rrr#oyr#.',
      '............#rRRRRRRRRRRr#..',
      '.............##r#######r#...',
      '.............#r#W#RR#W##....',
      '.............#R#W#RR###.....',
      '.............#Rryy#R#.......',
      '.............#Rrooo#R.......',
      '...######....#Rryyy#R.R.....',
      '..#ffRRRR##..#Rrooo#.R......',
      '..#RRrrrRRR##fRryyy#........',
      '..#rr###rRRRRRrooo##........',
      '...##...##rrrroo##..........',
      '..#ffRRRRR######RRRRR##.....',
      '.#RRRroRRRroRRRRoRRRroR#....',
      '#RRr#rrrrrrrrrrrrrrrrrr#....',
      '.###.##################.....',
    ]);
  }

  function boulder(rect) {
    stamp(rect, 1, 2, {
      d: '#3d3447', l: '#aea6aa', w: '#e3d9cd', m: '#807986', s: '#5c576a',
    }, [
      '..........##########..........',
      '.......###wwwwwwwwll###.......',
      '.....##wwwwlllllllmmmml##.....',
      '....#wwwlllllllllmmmmmmml#....',
      '...#wwllllmmmlllmmmmmmmmml#...',
      '...#wllllmmmmllmmmmmsmmmml#...',
      '..#wllmmmmmmmmmmmmmmsmmmmml#..',
      '.#wllmmmsmmmmmmmmmmsmmmmmmml#.',
      '.#wllmmmmssmmmmmmsmmmmmmmmml#.',
      '.#llmmmmmmsmmmmmsmmmmmmmmmmm#.',
      '#llmmmmmmmssmmsmmmmmmmmmmmmsd#',
      '#llmmmmmmmmmsmmmmmmmmmmmmmssd#',
      '#llmmmmmmmmmsmmmmmmmmmmmmsssd#',
      '#lmmmmmmmmmmmsmmmmmmmssmssssd#',
      '#lmmmmmmmmmmsdmmmmmmssmsssssd#',
      '#lmmmmmmmmmsdmmmmmmsssssssssd#',
      '.#mmmmmmmmmsmmmmmmsssssssssd#.',
      '.#mmmmssmmsmmmmmsssssssdsssd#.',
      '.#ssmmmsmmsmmsssssssssddssd#..',
      '..#ssssssssssssssssssddsssd#..',
      '..#dssssssssssssssddddssdd#...',
      '...#dsssssssssssddddssddd#....',
      '....#dssssssddddssssdddd#.....',
      '.....##ddddssssssddddd##......',
      '.......##ddddddddddd##........',
      '.........###########..........',
    ]);
  }

  function hammer(rect) {
    stamp(rect, 4, 3, {
      ...gold, m: '#84b7d4', s: '#446392', l: '#c7f4fa',
    }, [
      '.........####...........',
      '........#Wllm#..........',
      '.......#Wllmmm#.........',
      '......#Wllmssmm#........',
      '.....#Wllmsmlsmm#.......',
      '......#lmsmmlmsmm#......',
      '.......#smmlmmlsmm#.....',
      '........#mlmmlmmsmm#....',
      '.........#mmlmmms#mm#...',
      '..........#mmsmm#Wmmm#..',
      '..........#g#ss#Wmmms#..',
      '.........#ygo##Wmmms#...',
      '........#ygob##mmms#....',
      '.......#ygob#..#ss#.....',
      '......#ygob#....##......',
      '.....#ygob#.............',
      '....#ygob#..............',
      '...#ygob#...............',
      '..#ygob#................',
      '.#ooob#.................',
      '#ygob#..................',
      '#gob#...................',
      '.###....................',
    ]);
  }

  function key(rect) {
    stamp(rect, 4, 4, gold, [
      '..............oooooo....',
      '............oyyyyyyyyo..',
      '...........oyWWWggggggo.',
      '...........oyWgggoooggo.',
      '..........oyWggobbbboggo',
      '..........oyggob....oggo',
      '..........oyggob....oggo',
      '..........oyggob....oggo',
      '..........oygggooooogggo',
      '.........oyyggggggggggo.',
      '........oyygggoogggggo..',
      '.......oyygggobbooooo...',
      '......oyygggob..bbbb....',
      '.....oyygggob...........',
      '....oyygggob............',
      '...oyygggggo............',
      '..oyygggogggo...........',
      '.oyygggobogo............',
      'oyyggggobbbo............',
      'oygggoggo...............',
      '.oggoogggo..............',
      '..oob.ogo...............',
      '...b..bb................',
    ]);
  }

  function arch(rect, open, gate) {
    const border = '#151223';
    const base = gate ? '#59607d' : '#a3532e';
    const light = gate ? '#91a6bc' : '#eeab51';
    rect(1, 8, 30, 24, border);
    rect(3, 5, 26, 3, border);
    rect(6, 2, 20, 3, border);
    rect(9, 1, 14, 2, border);
    rect(7, 3, 18, 4, base);
    rect(4, 6, 24, 3, base);
    rect(8, 3, 16, 2, light);
    rect(4, 6, 24, 1, light);
    for (const x of [2, 25]) {
      for (const y of [9, 16, 23]) {
        rect(x, y, 5, 6, base);
        rect(x, y, 5, 1, light);
        rect(x + 1, y, 1, 5, light);
      }
    }
    rect(2, 30, 28, 2, base);
    rect(3, 30, 26, 1, light);
    if (gate) {
      for (const x of [9, 13, 17, 21]) {
        rect(x, 9, 2, 20, base);
        rect(x, 9, 1, 19, light);
      }
      rect(7, 17, 18, 3, border);
      rect(7, 18, 18, 1, light);
      rect(11, 14, 10, 10, gold.b);
      rect(11, 14, 10, 8, gold.g);
      rect(11, 14, 10, 1, gold.y);
      rect(14, 16, 4, 3, border);
      rect(15, 19, 2, 2, border);
    } else {
      const jewel = open ? '#36ef9d' : '#ff4358';
      rect(11, 2, 10, 7, border);
      rect(12, 3, 8, 4, jewel);
      rect(14, 7, 4, 2, jewel);
      rect(13, 3, 2, 2, '#fffaee');
      if (open) {
        rect(9, 11, 14, 19, '#106a64');
        rect(11, 10, 10, 19, '#1fa76d');
        rect(12, 12, 8, 18, '#89ffac');
        rect(13, 15, 6, 15, '#fffcd6');
        rect(8, 29, 16, 2, '#fffcd6');
      } else {
        for (const x of [8, 12, 16, 20]) {
          rect(x, 10, 3, 19, '#763343');
          rect(x, 10, 1, 17, '#9d4541');
        }
        rect(8, 18, 16, 3, border);
        rect(12, 16, 8, 7, gold.o);
        rect(14, 18, 4, 3, border);
        rect(15, 21, 2, 2, border);
      }
    }
  }

  const painters = {
    diamond, hammer, key, boulder, snake, player,
    gate: rect => arch(rect, false, true),
    exit: rect => arch(rect, false, false),
    openExit: rect => arch(rect, true, false),
  };

  function icon(ctx, type, x, y, size, facing = 'right') {
    const id = type + facing;
    if (!painters[type]) return;
    if (!sprites.has(id)) {
      const target = surface();
      if (facing === 'left') {
        target.translate(unit, 0);
        target.scale(-1, 1);
      }
      painters[type](brush(target), facing);
      sprites.set(id, surfaces.get(target));
    }
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprites.get(id), x, y, size, size);
    ctx.imageSmoothingEnabled = smoothing;
  }

  function glow(ctx, x, y, r, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function hammerTarget(ctx, level) {
    const { player, playerGrid, tileSize: size } = level;
    if ((player.inventory == null || player.inventory[player.selectedItemIndex] == null ? undefined : player.inventory[player.selectedItemIndex].type) !== 'hammer') return;
    const offsets = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
    const [dx, dy] = offsets[player.facingDirection];
    const col = playerGrid.col + dx;
    const row = playerGrid.row + dy;
    if ((level.grid[row] == null ? undefined : level.grid[row][col]) !== 'R') return;
    const x = (col + 0.5) * size;
    const y = (row + 0.5) * size;
    glow(ctx, x + size / 4, y + size / 4, size * 0.3, '#ffd347c4');
    icon(ctx, 'hammer', x, y, size / 2);
  }

  function render(ctx, level) {
    const { currentLevel, tileSize: size, camera, playerGrid, player } = level;
    const world = worlds[currentLevel.world] ? currentLevel.world : 'angkor_wat';
    const time = level.levelElapsedTime;
    const scale = size / unit;
    const rect = brush(ctx);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const map = terrain(level, world);
    const canvas = surfaces.get(map.ctx);
    ctx.drawImage(canvas, 0, 0, canvas.width * scale, canvas.height * scale);
    rect(0, 0, canvas.width * scale, canvas.height * scale, '#120a273b');
    const blue = world === 'tibet';
    for (const { x, y } of map.lamps) {
      const cx = (x + 0.5) * size;
      const cy = (y + 0.4) * size;
      const frame = Math.floor(time / 150 + x + y) % 3;
      glow(ctx, cx, cy, size * (1.8 + frame * 0.04), blue ? '#46faff48' : '#ff812f5c');
      glow(ctx, cx, cy, size * 0.55, blue ? '#d8ffffb3' : '#ffba36ba');
      ctx.save();
      ctx.translate(x * size, y * size);
      ctx.scale(scale, scale);
      torch(rect, blue, frame);
      ctx.restore();
    }

    function draw(type, col, row, facing = 'right') {
      const x = col * size;
      const y = row * size;
      if (x + size < camera.x || y + size < camera.y ||
          x > camera.x + level.viewportWidth || y > camera.y + level.viewportHeight) return;
      const cx = x + size / 2;
      const cy = y + size / 2;
      const phase = time / 360 + col + 3 * row;
      let offset = 0;
      if (type === 'diamond' || type === 'hammer' || type === 'key') {
        const gem = type === 'diamond';
        offset = Math.round(Math.sin(phase)) * scale;
        glow(ctx, cx, cy, size * 0.72, gem ? '#18edff85' : '#ffc43478');
        const sparkle = Math.floor(phase * 3) % 10;
        if (sparkle < 4) {
          const radius = [1, 3, 2, 1][sparkle] * scale;
          const sx = x + 26 * scale;
          const sy = y + 6 * scale + offset;
          rect(sx - radius, sy, radius * 2 + scale, scale, '#fffbe9');
          rect(sx, sy - radius, scale, radius * 2 + scale, '#fffbe9');
        }
      } else if (type === 'player') {
        glow(ctx, cx, cy, size * 1.7, '#ffc45266');
        if (level.moveCooldown > 60) offset = -scale;
      } else if (type === 'snake') {
        glow(ctx, cx, cy, size * 0.7, '#f2153366');
      } else if (type === 'boulder') {
        rect(x + 6 * scale, y + 26 * scale, 20 * scale, 4 * scale, '#090b1777');
      }
      icon(ctx, type, x, y + offset, size, facing);
      if (type === 'openExit') glow(ctx, cx, cy, size, '#77ffbc8a');
    }

    level.grid.forEach((row, y) => {
      row.forEach((tile, x) => {
        if (tile === 'G') draw('gate', x, y);
        if (tile === 'E') draw(level._isExitUnlocked() ? 'openExit' : 'exit', x, y);
      });
    });
    for (const list of [level.diamonds, level.items, level.obstacles, level.enemies]) {
      for (const entity of list) {
        if (!entity.isActive || entity.isDead || entity.isCollected) continue;
        draw(entity.type, entity.col, entity.row, entity.direction < 0 ? 'left' : 'right');
      }
    }
    if (player && !player.isDead) {
      hammerTarget(ctx, level);
      if (player.invulnerable && Math.floor(time / 100) % 2 === 0) ctx.globalAlpha *= 0.45;
      draw('player', playerGrid.col, playerGrid.row, player.facingDirection);
    }
    ctx.restore();
  }

  GameGlobal.TileArt = { render, icon };
})();
