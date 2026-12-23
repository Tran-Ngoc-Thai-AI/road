import * as THREE from 'three';

// Mọi biển hiệu nằm chung một ảnh 2048 x 2048, vẽ một lần bằng canvas.
// Tên quán đều hư cấu.

const SHOPS: [string, string?][] = [
  ['PHỞ BÀ TƯ', 'Tái · Nạm · Gầu'], ['CƠM TẤM CÔ BA', 'Sườn · Bì · Chả'], ['BÁNH MÌ ÔNG TÁM', 'Nóng giòn cả ngày'], ['CÀ PHÊ VỢT', 'Đen đá · Bạc xỉu'],
  ['HỦ TIẾU GÕ'], ['SỬA XE · VÁ ÉP', 'Bơm hơi miễn phí'], ['HỚT TÓC NAM', 'Cạo mặt · Ráy tai'], ['BÚN BÒ O LAN'],
  ['TẠP HÓA CHÚ BẢY', 'Có bán thiếu (không)'], ['TIỆM VÀNG KIM LỘC'], ['NHÀ NGHỈ HOA SÚNG', 'Còn phòng'], ['BIA HƠI GÓC PHỐ', 'Dô! Dô! Dô!'],
  ['PHOTO · IN MÀU'], ['THUỐC TÂY SỐ 9'], ['MAY ÁO DÀI CÔ THU'], ['GIẶT ỦI 24H'],
  ['CHÈ BA MÀU'], ['ỐC ĐÊM', 'Ốc hương · Nghêu · Sò'], ['LẨU DÊ NĂM RÂU'], ['TRÀ SỮA MÂY TÍM'],
  ['ĐIỆN NƯỚC HAI LÚA'], ['RỬA XE BỌT TUYẾT'], ['TIỆM NET 3 NGÀN', 'Máy lạnh'], ['HẢI SẢN TƯƠI SỐNG'],
  ['ÁO CƯỚI UYÊN ƯƠNG'], ['VÉ SỐ ĐẠI CÁT', 'Chiều xổ!'], ['KHOAN CẮT BÊ TÔNG', 'Gọi là có mặt'], ['KARAOKE LÚA VÀNG'],
  ['CHÁO LÒNG DÌ SÁU'], ['KÍNH MẮT SÁNG'], ['NHA KHOA CƯỜI TƯƠI'], ['HOA TƯƠI ĐÔ THỊ'],
  ['MẮT KIẾNG BA TÊ'], ['BÁNH XÈO MƯỜI'], ['MẮM RUỐC DÌ HAI', 'Thơm nức mũi'], ['QUẦN ÁO GIÁ SỈ'],
  ['XE ÔM TƯ CHẬM', 'Chậm mà chắc'], ['BÒ KHO KHỔNG LỒ'], ['NƯỚC MÍA SIÊU SẠCH'], ['HỦ TIẾU NAM KỲ'],
];
export const BANNERS = ['XUẤT PHÁT', 'VỀ ĐÍCH', 'KHU PHỐ VĂN HÓA', 'CHỢ BÌNH AN', 'CHÚC MỪNG NĂM MỚI', 'ĐỘI MŨ BẢO HIỂM NHÉ!'] as const;
const STYLES = [['#c9281f', '#ffe36b'], ['#0d5bb5', '#ffffff'], ['#f5c61e', '#c01c14'], ['#0b7a48', '#fff6c8'], ['#ffffff', '#c9281f'], ['#5a2a8c', '#ffd94a'], ['#e8641b', '#ffffff'], ['#12233f', '#7ff0ff']];

export type UV = [u0: number, v0: number, u1: number, v1: number];
export const SHOP_COUNT = SHOPS.length;
const style = (i: number) => STYLES[(i * 5 + Math.floor(i / 4)) % STYLES.length];
/** Màu nền của biển, là màu ánh sáng biển hắt xuống đường. */
export const shopColor = (i: number) => parseInt(style(i)[0].slice(1), 16);
const cell = (col: number, row: number, cols = 1): UV => [col / 4 + 0.001, 1 - (row + 1) / 16 + 0.001, (col + cols) / 4 - 0.001, 1 - row / 16 - 0.001];
export const shopUV = (i: number): UV => cell(i % 4, Math.floor(i / 4));
export const bannerUV = (name: (typeof BANNERS)[number]): UV => { const i = BANNERS.indexOf(name); return cell((i % 2) * 2, 11 + Math.floor(i / 2), 2); };
/** Ô trắng, dùng cho cửa sổ và đèn phát sáng một màu. */
export const WHITE_UV: UV = [0.01, 0.01, 0.02, 0.02];

let atlas: THREE.CanvasTexture | null = null;

export function signAtlas(): THREE.CanvasTexture {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const text = (s: string, x: number, y: number, size: number, max: number) => {
    c.font = `900 ${size}px "Segoe UI", Roboto, Arial, sans-serif`;
    c.fillText(s, x, y, max);
  };
  SHOPS.forEach(([name, sub], i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 128, [bg, fg] = style(i);
    c.fillStyle = bg; c.fillRect(x, y, 512, 128);
    c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(x + 7, y + 7, 498, 114);
    c.fillStyle = fg;
    text(name, x + 256, y + (sub ? 50 : 66), sub ? 58 : 68, 470);
    if (sub) text(sub, x + 256, y + 98, 28, 460);
  });
  BANNERS.forEach((name, i) => {
    const x = (i % 2) * 1024, y = (11 + Math.floor(i / 2)) * 128;
    c.fillStyle = i === 1 ? '#111' : '#c9181e'; c.fillRect(x, y, 1024, 128);
    if (i === 1) { c.fillStyle = '#fff'; for (let k = 0; k < 32; k++) { c.fillRect(x + k * 32, y + (k % 2) * 14, 32, 14); c.fillRect(x + k * 32, y + 100 + (k % 2) * 14, 32, 14); } }
    c.fillStyle = '#ffe23d';
    text(name, x + 512, y + 66, 84, 960);
  });
  c.fillStyle = '#fff'; c.fillRect(0, 1920, 128, 128);
  atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  return atlas;
}
