// Mọi con số cân bằng nằm ở đây. Đơn vị: mét, giây, m/s, đồng.

export const KMH = 1 / 3.6;
export const DT = 1 / 60;
export const START_S = 60;
export const SIDEWALK = 3.5;

export type Zone = 'houses' | 'market' | 'park' | 'tower' | 'bridge';
export type Segment = { len: number; curve: number; grade?: number; zone: Zone };

export type BikeDef = {
  id: string; name: string; desc: string; price: number;
  vmax: number; accel: number; grip: number; durability: number; color: number;
};

export const BIKES: BikeDef[] = [
  { id: 'cub', name: 'Cúp Cà Tàng', desc: 'Xe của ngoại để lại. Kêu to hơn chạy.', price: 0, vmax: 112 * KMH, accel: 8, grip: 1, durability: 100, color: 0x3f9c8f },
  { id: 'so', name: 'Sóng Gió 125', desc: 'Xe số quốc dân, bền và lanh.', price: 6_000_000, vmax: 128 * KMH, accel: 10, grip: 1.12, durability: 130, color: 0xc8342b },
  { id: 'con', name: 'Cọp Côn Tay 150', desc: 'Lên ga là cả xóm biết.', price: 14_000_000, vmax: 148 * KMH, accel: 12.5, grip: 1.25, durability: 150, color: 0x2450c8 },
];

export type RaceDef = {
  id: string; name: string; time: 'morning' | 'rain' | 'night';
  halfWidth: number; grip: number;
  /** số xe cộ quanh người chơi */
  traffic: number;
  /** tốc độ tối đa trung bình của đối thủ */
  rivalV: number;
  /** cảnh sát xuất hiện khi người chơi đi được các phần này của chặng */
  cops: number[]; copV: number;
  /** thưởng hạng 1, 2, 3 và tiền phạt khi bị bắt */
  prizes: [number, number, number]; fine: number;
  desc: string;
  /** vũ khí phát cho đối thủ, người hung hăng nhất nhận trước */
  weapons: WeaponType[];
  segments: Segment[];
};

/** R mét thành độ cong; dương là cua phải. */
const R = (r: number) => 1 / r;

export const RACES: RaceDef[] = [
  {
    id: 'cholon', name: 'Sáng Chợ Lớn', time: 'morning', halfWidth: 7, grip: 1, traffic: 22, rivalV: 106 * KMH, cops: [0.55], copV: 106 * KMH, prizes: [2_500_000, 1_500_000, 1_000_000], fine: 500_000,
    desc: 'Đường rộng, chợ đông, nắng đẹp. Hợp để làm quen.', weapons: ['dep', 'choi'],
    segments: [
      { len: 400, curve: 0, zone: 'houses' }, { len: 250, curve: R(420), zone: 'houses' },
      { len: 350, curve: 0, zone: 'market' }, { len: 300, curve: -R(320), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 250, curve: -R(400), zone: 'houses' },
      { len: 350, curve: 0, zone: 'houses' }, { len: 300, curve: R(280), zone: 'market' },
      { len: 500, curve: 0, zone: 'tower' },
    ],
  },
  {
    id: 'binhthanh', name: 'Chiều mưa Bình Thạnh', time: 'rain', halfWidth: 6.5, grip: 0.78, traffic: 24, rivalV: 117 * KMH, cops: [0.35], copV: 118 * KMH, prizes: [4_000_000, 2_500_000, 1_500_000], fine: 1_000_000,
    desc: 'Đường trơn, thắng sớm vào. Có cầu qua sông.', weapons: ['dep', 'choi', 'chao'],
    segments: [
      { len: 350, curve: 0, zone: 'houses' }, { len: 260, curve: -R(260), zone: 'houses' },
      { len: 240, curve: R(240), zone: 'market' }, { len: 250, curve: 0, zone: 'park' },
      { len: 160, curve: 0, grade: 0.055, zone: 'bridge' }, { len: 200, curve: 0, zone: 'bridge' },
      { len: 160, curve: 0, grade: -0.055, zone: 'bridge' }, { len: 280, curve: R(220), zone: 'houses' },
      { len: 300, curve: 0, zone: 'houses' }, { len: 300, curve: -R(230), zone: 'tower' },
      { len: 400, curve: 0, zone: 'tower' }, { len: 220, curve: -R(200), zone: 'houses' },
      { len: 220, curve: R(200), zone: 'houses' }, { len: 660, curve: 0, zone: 'market' },
    ],
  },
  {
    id: 'dem', name: 'Đêm Sài Gòn', time: 'night', halfWidth: 7, grip: 1, traffic: 32, rivalV: 133 * KMH, cops: [0.25, 0.65], copV: 134 * KMH, prizes: [8_000_000, 5_000_000, 3_000_000], fine: 2_000_000,
    desc: 'Cua gắt, xe đông, hai anh cảnh sát thức khuya.', weapons: ['chao', 'choi', 'dep', 'chao'],
    segments: [
      { len: 350, curve: 0, zone: 'tower' }, { len: 220, curve: R(170), zone: 'tower' },
      { len: 260, curve: 0, zone: 'houses' }, { len: 220, curve: -R(150), zone: 'houses' },
      { len: 200, curve: 0, zone: 'market' }, { len: 240, curve: -R(180), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 140, curve: 0, grade: 0.06, zone: 'bridge' },
      { len: 160, curve: 0, zone: 'bridge' }, { len: 140, curve: 0, grade: -0.06, zone: 'bridge' },
      { len: 240, curve: R(150), zone: 'tower' }, { len: 300, curve: 0, zone: 'tower' },
      { len: 200, curve: R(200), zone: 'houses' }, { len: 220, curve: -R(140), zone: 'market' },
      { len: 350, curve: 0, zone: 'houses' }, { len: 260, curve: -R(190), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 220, curve: R(150), zone: 'houses' },
      { len: 680, curve: 0, zone: 'tower' },
    ],
  },
];

export type VehicleType = 'moto' | 'load' | 'bagac' | 'car' | 'bus';
/** dài, rộng (m), khoảng tốc độ (m/s), tỉ lệ xuất hiện */
export const VEHICLES: Record<VehicleType, { len: number; wid: number; v: [number, number]; share: number }> = {
  moto: { len: 2, wid: 0.7, v: [8, 14], share: 0.45 },
  load: { len: 2.2, wid: 1.3, v: [6, 10], share: 0.17 },
  bagac: { len: 3.2, wid: 1.4, v: [5, 8], share: 0.1 },
  car: { len: 4.4, wid: 1.9, v: [9, 15], share: 0.2 },
  bus: { len: 9.5, wid: 2.5, v: [8, 12], share: 0.08 },
};

export type HazardType = 'pothole' | 'barrier' | 'banhmi' | 'cafe' | 'stall';
export const HAZARDS: Record<HazardType, { len: number; wid: number }> = {
  pothole: { len: 1.4, wid: 1.4 },
  barrier: { len: 3, wid: 2.4 },
  banhmi: { len: 2, wid: 1.2 },
  cafe: { len: 2.6, wid: 1.8 },
  stall: { len: 2.6, wid: 1.8 },
};

export const REPAIR_COST = 500_000;

export const FALL_TIME = 3;

export const COP = { spawnBehind: 45, range: 6, slow: 20 * KMH, bustTime: 1.5, loseDistance: 170, patience: 40 };

export const RIVALS = [
  { name: 'Tèo Lùn', shirt: 0xf2c230, helmet: 0x2f6fd0, aggression: 0.5 },
  { name: 'Sáu Lèo', shirt: 0x3a9a58, helmet: 0xf0ead8, aggression: 0.3 },
  { name: 'Bảy Nhớt', shirt: 0x33343c, helmet: 0xf2c230, aggression: 0.8 },
  { name: 'Tư Ghiền', shirt: 0xe87a2a, helmet: 0x33343c, aggression: 0.6 },
  { name: 'Út Rồ Ga', shirt: 0xe35d9a, helmet: 0xe35d9a, aggression: 0.4 },
  { name: 'Hai Cà Khịa', shirt: 0x8a4fb0, helmet: 0x3a9a58, aggression: 1 },
  { name: 'Ba Bốc Đầu', shirt: 0x59b8c4, helmet: 0xd8322a, aggression: 0.7 },
];

export type AttackType = 'punch' | 'kick';
/** tầm ngang, sát thương, thời gian chờ, lực đẩy ngang */
export const ATTACKS: Record<AttackType, { reach: number; damage: number; cooldown: number; push: number }> = {
  punch: { reach: 1.9, damage: 20, cooldown: 0.45, push: 2 },
  kick: { reach: 2.3, damage: 12, cooldown: 0.95, push: 8 },
};

export type WeaponType = 'dep' | 'choi' | 'chao';
/** như ATTACKS, thêm số cú trúng trước khi gãy */
export const WEAPONS: Record<WeaponType, { name: string; reach: number; damage: number; cooldown: number; push: number; uses: number }> = {
  dep: { name: 'Dép tổ ong', reach: 1.9, damage: 26, cooldown: 0.4, push: 2.5, uses: 8 },
  choi: { name: 'Chổi chà', reach: 2.9, damage: 26, cooldown: 0.7, push: 4, uses: 6 },
  chao: { name: 'Chảo', reach: 1.9, damage: 45, cooldown: 0.95, push: 6, uses: 4 },
};
/** đối thủ giơ vũ khí bao lâu (giây) trước khi đánh, để người chơi kịp né hoặc giật */
export const WINDUP = 0.5;
/** Vọt: nhanh hơn bao nhiêu lần, xả hết thanh trong bao lâu (giây), và mức nạp (thanh đầy là 1) */
export const BOOST = { start: 0.3, vmax: 1.2, accel: 1.6, seconds: 4, near: 0.12, hit: 0.08, down: 0.25 };
/** Lách sát: khoảng hở tối đa (m), chênh tốc độ tối thiểu; tiền thưởng và phần tối đa so với thưởng hạng 1 */
export const STYLE = { gap: 0.6, speed: 25 * KMH, near: 20_000, down: 100_000, cap: 0.2 };
export const ATTACK_REACH_S = 2.4;
export const MAX_STAMINA = 100;
