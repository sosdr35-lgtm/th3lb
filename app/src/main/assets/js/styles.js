/* 10 visual styles. s = internal render scale (low = chunky pixels). */
const BASE = {
  fur:'#f08a24', fur2:'#c45a12', white:'#fff4e4', suit:'#2b3a7a', suit2:'#1f2a5c',
  scarf:'#e0343c', band:'#3b6fd8', gold:'#ffd04a', line:'#2a1630',
  roofTop:'#8a3a3a', roofSide:'#6a2a30', roofLine:'#4a1c24',
  crate:'#b8793a', crate2:'#7a4a22', enemy:'#2f55b8', enemy2:'#3a2a50', star:'#c8d0d8',
  textLine:'#1a0f26', text:'#ffffff', hudDim:'#ffd27a', heart:'#ff4a5a'
};
const LCDc = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'];
const NEON = {
  fur:'#ff9a3c', fur2:'#ff9a3c', white:'#ffffff', suit:'#4aa8ff', suit2:'#4aa8ff', scarf:'#ff3c6e', band:'#3cf0ff',
  gold:'#ffe03c', line:'#ffffff', roofTop:'#ff3cb4', roofSide:'#7a3cff', roofLine:'#3cf0ff', crate:'#ffb83c', crate2:'#ffb83c',
  enemy:'#b43cff', enemy2:'#ff3cb4', star:'#ff3c6e', text:'#ffffff', textLine:'#000000', hudDim:'#3cf0ff', heart:'#ff3c6e'
};
const mk = o => Object.assign({}, BASE, o);

const STYLES = [
  { id:'pixel', name:'Pixel + Light', bg:'bg_1_pixel.png', s:.4, outline:2.5, par:0.12, glowC:'rgba(255,190,90,.55)', glowR:150, fire:true, vig:.35,
    font:'monospace', hud:'std', ui:'#ff9a3c',
    pal:mk({ roofTop:'#a8402e', roofSide:'#7a2a3a', roofLine:'#4d1a30' }) },
  { id:'cel', name:'Cel Shaded', bg:'bg_2_cel.png', s:1.5, outline:2.8, par:0.1, vig:0,
    font:'"Trebuchet MS",Verdana,sans-serif', hud:'std', ui:'#2fd0d0',
    pal:mk({ roofTop:'#ee6a52', roofSide:'#cc4a44', roofLine:'#8f2a3c', line:'#2a2250', crate:'#f0a040', textLine:'#22304f' }) },
  { id:'real', name:'Realistic 3D', bg:'bg_3_real.png', s:1.25, outline:0, par:0.1, rain:true, shadow:true, glowC:'rgba(255,160,70,.5)', glowR:190, vig:.6,
    font:'"Trebuchet MS",sans-serif', hud:'std', ui:'#6a8fb8',
    pal:mk({ fur:'#d9792a', fur2:'#9a4a1a', white:'#e8dccb', suit:'#1e2a46', suit2:'#141c34', scarf:'#a82a30', band:'#31508f', gold:'#ffb13c',
      roofTop:'#4d5560', roofSide:'#38404a', roofLine:'#222830', crate:'#6a5236', crate2:'#3f2f1e', enemy:'#2a3a5a', textLine:'#000' }) },
  { id:'hand', name:'Hand Painted', bg:'bg_4_hand.png', s:1.25, outline:1.4, par:0.12, glowC:'rgba(255,170,70,.4)', glowR:140, vig:.38,
    font:'Georgia,serif', hud:'std', ui:'#7fb88a',
    pal:mk({ line:'#3a2418', roofTop:'#7e5c3a', roofSide:'#5c4630', roofLine:'#3a2a1c', textLine:'#2a1a10' }) },
  { id:'voxel', name:'Voxel Blocks', bg:'bg_5_voxel.png', s:1/3, outline:3, blocky:true, vox:true, par:0.1, cubes:true, vig:0,
    font:'monospace', hud:'std', ui:'#ff8fc0',
    pal:mk({ line:'#3a2040', roofTop:'#44cf6a', roofSide:'#a46a3c', roofLine:'#7a4a28', textLine:'#3a2040' }) },
  { id:'neon', name:'Neon Lines', bg:'bg_6_neon.png', s:1.1, neon:true, par:0.1, vig:.3,
    font:'"Trebuchet MS",sans-serif', hud:'std', ui:'#ff3cb4', pal:mk(NEON) },
  { id:'8bit', name:'8-Bit Console', bg:'bg_7_8bit.png', s:1/3, outline:3, par:0.14, vig:0,
    font:'monospace', hud:'8bit', ui:'#5c94fc',
    pal:mk({ fur:'#f89838', fur2:'#c84c0c', white:'#fcfcfc', suit:'#3c3cbc', suit2:'#2020a0', scarf:'#d82800', band:'#2038ec', gold:'#fcd838', line:'#000000',
      roofTop:'#c84c0c', roofSide:'#a81000', roofLine:'#600000', crate:'#e8a038', crate2:'#7c4400', enemy:'#0058f8', enemy2:'#000000', textLine:'#000000' }) },
  { id:'strategy', name:'Strategy Map', bg:'bg_8_strategy.png', s:1, outline:2, par:0.25, vig:.45, glowC:'rgba(255,200,110,.35)', glowR:120,
    font:'Georgia,serif', hud:'strategy', ui:'#e0a040',
    pal:mk({ roofTop:'#8a5a2a', roofSide:'#6a421e', roofLine:'#432812', line:'#2a1608', textLine:'#2a1608' }) },
  { id:'90s', name:'90s 3D Game', bg:'bg_9_90s.png', s:1/2, outline:1.6, par:0.12, vig:.35, cls:'scan90', glowC:'rgba(255,230,150,.35)', glowR:120,
    font:'monospace', hud:'std', ui:'#a07aff',
    pal:mk({ line:'#1a0f3a', roofTop:'#7a5ab8', roofSide:'#4f3a8a', roofLine:'#2f2260', textLine:'#1a0f3a' }) },
  { id:'lcd', name:'Green LCD', bg:'bg_10_lcd.png', s:1/3, outline:3, par:0.1, vig:0, cls:'lcd',
    font:'monospace', hud:'lcd', ui:'#9bbc0f',
    pal:mk({ fur:LCDc[2], fur2:LCDc[1], white:LCDc[3], suit:LCDc[1], suit2:LCDc[0], scarf:LCDc[0], band:LCDc[0], gold:LCDc[3], line:LCDc[0],
      roofTop:LCDc[1], roofSide:LCDc[2], roofLine:LCDc[0], crate:LCDc[2], crate2:LCDc[0], enemy:LCDc[1], enemy2:LCDc[0], star:LCDc[0],
      text:LCDc[0], textLine:LCDc[3], hudDim:LCDc[1], heart:LCDc[0] }) }
];
