import type { Food } from './foods';
import type { Language } from './i18n';

export const THEME_IDS = ['supply', 'tram-van-vi', 'hoi-meo', 'que-trua', 'khui-vi', 'duyen-vi'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

const THEME_ALIASES: Record<string, ThemeId> = {
  supply: 'supply',
  cs2: 'supply',
  'ket-hoi-tho-lun': 'supply',
  'tram-tiep-te': 'supply',
  'tram-van-vi': 'tram-van-vi',
  dispatch: 'tram-van-vi',
  'hoi-meo': 'hoi-meo',
  cats: 'hoi-meo',
  'que-trua': 'que-trua',
  oracle: 'que-trua',
  'khui-vi': 'khui-vi',
  pig: 'khui-vi',
  'duyen-vi': 'duyen-vi',
  fate: 'duyen-vi',
  genshin: 'duyen-vi',
};

export function parseTheme(raw: unknown): ThemeId | null {
  if (typeof raw !== 'string') return null;
  return THEME_ALIASES[raw.trim().toLowerCase()] ?? null;
}

export type ThemeMeta = {
  id: ThemeId;
  label: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  open: Record<Language, string>;
  again: Record<Language, string>;
  opening: Record<Language, string>;
  catalog: Record<Language, string>;
};

export const THEMES: Record<ThemeId, ThemeMeta> = {
  supply: {
    id: 'supply',
    label: { vi: 'Mở hòm', en: 'Case' },
    title: { vi: 'Mở hòm ăn trưa', en: 'Open a lunch case' },
    subtitle: { vi: 'Quay băng chuyền kiểu mở hòm kinh điển', en: 'Classic horizontal case-opening reel' },
    open: { vi: 'MỞ HÒM', en: 'OPEN CASE' },
    again: { vi: 'MỞ LẠI', en: 'OPEN AGAIN' },
    opening: { vi: 'ĐANG MỞ HÒM…', en: 'OPENING CASE…' },
    catalog: { vi: 'Vật phẩm trong hòm', en: 'Items in this case' },
  },
  'tram-van-vi': {
    id: 'tram-van-vi',
    label: { vi: 'Trạm vận vị', en: 'Dispatch' },
    title: { vi: 'Trạm vận vị', en: 'Flavour dispatch' },
    subtitle: { vi: 'Điều phối kiện món ăn theo đúng ngân sách', en: 'Dispatch a lunch parcel matched to your budget' },
    open: { vi: 'ĐIỀU PHỐI MÓN', en: 'DISPATCH PARCEL' },
    again: { vi: 'ĐIỀU PHỐI LẠI', en: 'DISPATCH AGAIN' },
    opening: { vi: 'KIỆN HÀNG ĐANG TỚI…', en: 'PARCEL ARRIVING…' },
    catalog: { vi: 'Thực đơn của trạm', en: 'The station menu' },
  },
  'hoi-meo': {
    id: 'hoi-meo',
    label: { vi: 'Hội mèo', en: 'Cat crew' },
    title: { vi: 'Hội mèo chọn món', en: 'Cats choose lunch' },
    subtitle: { vi: 'Ba bé mèo đề xuất 3 món — chọn món bạn ưng nhất', en: 'Three cats roll 3 picks — tap your favorite' },
    open: { vi: 'NHỜ MÈO CHỌN', en: 'LET CATS PICK' },
    again: { vi: 'CHỌN LẠI 3 MÓN', en: 'ROLL 3 AGAIN' },
    opening: { vi: 'HỘI MÈO ĐANG CHỌN…', en: 'CATS ARE CHOOSING…' },
    catalog: { vi: 'Mèo chọn trong đây', en: "The cats' menu" },
  },
  'que-trua': {
    id: 'que-trua',
    label: { vi: 'Quẻ trưa', en: 'Oracle' },
    title: { vi: 'Quẻ trưa', en: 'Lunch oracle' },
    subtitle: { vi: 'Lắc ống xăm xin quẻ món trưa & một lời nhắn nhỏ', en: 'Shake the bamboo tube for a dish & lunch fortune' },
    open: { vi: 'XIN MỘT QUẺ', en: 'DRAW A FORTUNE' },
    again: { vi: 'XIN QUẺ KHÁC', en: 'DRAW ANOTHER' },
    opening: { vi: 'ĐANG LẮC ỐNG XĂM…', en: 'SHAKING THE TUBE…' },
    catalog: { vi: 'Những vị đang chờ', en: 'Flavours waiting for you' },
  },
  'khui-vi': {
    id: 'khui-vi',
    label: { vi: 'Khui vị', en: 'Blind pig' },
    title: { vi: 'Khui vị · Heo gốm', en: 'Crack the pig' },
    subtitle: { vi: 'Chạm 3 lần lên chú heo gốm để đập khui món bí mật', en: 'Tap the ceramic pig 3 times to crack open a hidden dish' },
    open: { vi: 'ĐẬP HEO · KHUI VỊ', en: 'CRACK THE PIG' },
    again: { vi: 'KHUI CHÚ HEO KHÁC', en: 'ANOTHER PIG' },
    opening: { vi: 'ĐẬP TIẾP TRÊN CHÚ HEO…', en: 'TAP THE PIG…' },
    catalog: { vi: 'Trong heo có gì?', en: 'Inside the pig' },
  },
  'duyen-vi': {
    id: 'duyen-vi',
    label: { vi: 'Duyên vị', en: 'Fate wish' },
    title: { vi: 'Duyên vị', en: 'Flavour fate' },
    subtitle: { vi: 'Cầu sao băng hương vị — bùng sáng 3★ · 4★ · 5★ theo món', en: 'Summon a shooting star — reveals 3★ · 4★ · 5★ dish tier' },
    open: { vi: 'GẶP MÓN HÔM NAY', en: 'MEET TODAY’S DISH' },
    again: { vi: 'GẶP THÊM MỘT VỊ', en: 'ANOTHER FLAVOUR' },
    opening: { vi: 'THEO HƯƠNG QUA PHỐ…', en: 'FOLLOWING THE AROMA…' },
    catalog: { vi: 'Những hương vị chờ gặp', en: 'Flavours waiting for you' },
  },
};

export const ORACLE_CHARMS: ReadonlyArray<{ title: string; vi: string; en: string }> = [
  { title: 'TRI TÚC', vi: 'Bữa ăn vừa đủ không cần cầu kỳ, miễn đứng dậy thấy mình được chăm sóc.', en: 'A meal does not need to impress anyone—only leave you cared for.' },
  { title: 'NHẤT VỊ', vi: 'Cùng một món, mỗi ngày nếm lại thấy khác. Thử miếng đầu khi chưa nhìn điện thoại.', en: 'The same dish tastes new each day. Try the first bite away from screens.' },
  { title: 'TÙY DUYÊN', vi: 'Không phải cuộc gặp nào cũng cần tính trước. Một vị lạ có thể thành quán quen.', en: 'Not every good match is planned. A new taste can become your favorite.' },
  { title: 'QUY TÂM', vi: 'Deadline còn đó, nhưng bữa trưa thì ở ngay đây. Dành trọn một lúc cho mình.', en: 'Deadlines can wait; lunch is right here. Take this quiet break for yourself.' },
  { title: 'ĐỒNG ẨM', vi: 'Rủ một người bạn ăn cùng, hoặc tự chúc mình một bữa thật ngon miệng.', en: 'Invite a friend along, or warmly wish yourself a good meal.' },
  { title: 'THONG THẢ', vi: 'Nhanh giúp ta tới nơi, chậm một chút giúp ta nhận ra mình đang thưởng thức.', en: 'Speed gets you there; slowing down lets you actually taste it.' },
];

export type FoodCategory = 'rice' | 'noodle' | 'quick' | 'asian' | 'western' | 'hotpot';

export const FOOD_CATEGORIES: ReadonlyArray<{ id: FoodCategory; vi: string; en: string }> = [
  { id: 'rice', vi: 'Cơm & Xôi', en: 'Rice' },
  { id: 'noodle', vi: 'Bún · Phở · Mì', en: 'Noodles' },
  { id: 'quick', vi: 'Bánh & Nhanh', en: 'Quick bites' },
  { id: 'hotpot', vi: 'Lẩu & Cháo', en: 'Hotpot & Congee' },
  { id: 'asian', vi: 'Món Á', en: 'Asian' },
  { id: 'western', vi: 'Món Âu & Salad', en: 'Western & Salad' },
];

export function foodCategories(food: Food): FoodCategory[] {
  const text = `${food.name} ${food.sub}`.toLocaleLowerCase('vi');
  const tags: FoodCategory[] = [];
  if (/(cơm|xôi|bibimbap|risotto|biryani|gyudon|oyakodon|tendon|poke|kimbap|sushi)/.test(text)) tags.push('rice');
  if (/(phở|bún|mì|hủ tiếu|bánh canh|miến|bánh đa|ramen|udon|soba|pad thai|nui|lasagna|mac & cheese|gnocchi)/.test(text)) tags.push('noodle');
  if (/(bánh mì|bánh cuốn|bánh xèo|bánh hỏi|gỏi cuốn|nem nướng|sandwich|kebab|burger|pizza|taco|burrito|quesadilla|wrap|falafel|gà rán|dimsum|bò né|tteokbokki)/.test(text)) tags.push('quick');
  if (/(lẩu|cháo|canh )/.test(text)) tags.push('hotpot');
  if (/(nhật|hàn|hoa|thái|ấn độ|đài loan|singapore|ramen|udon|soba|sushi|bibimbap|kimbap|tteokbokki|pad thai|tom yum|dimsum|biryani|okonomiyaki|gyudon|teriyaki|tempura|sukiyaki|kimchi)/.test(text)) tags.push('asian');
  if (/(ý|mexico|quốc tế|pizza|burger|salad|bít tết|cá hồi|sườn nướng|fish & chips|sandwich|mac & cheese|lasagna|risotto|gnocchi|pesto|falafel|kebab|wrap)/.test(text)) tags.push('western');
  return tags;
}

export function matchesCategories(food: Food, selected: readonly FoodCategory[]): boolean {
  if (!selected.length) return true;
  const tags = foodCategories(food);
  return selected.some(cat => tags.includes(cat));
}
