// Dữ liệu tĩnh của game: hàng hóa, tin tức, tên bot, mẹo...
const GOODS = [
  { id: 'rice',    name: 'Lúa Gạo',   icon: '🌾', base: 60 },
  { id: 'herb',    name: 'Thảo Dược', icon: '🌿', base: 150 },
  { id: 'wood',    name: 'Gỗ Lim',    icon: '🪵', base: 210 },
  { id: 'peach',   name: 'Đào Tiên',  icon: '🍑', base: 250 },
  { id: 'salt',    name: 'Muối Biển', icon: '🧂', base: 300 },
  { id: 'coal',    name: 'Than Đá',   icon: '🪨', base: 420 },
  { id: 'tea',     name: 'Trà Sương', icon: '🍵', base: 520 },
  { id: 'silk',    name: 'Tơ Lụa',    icon: '🧵', base: 900 },
  { id: 'pottery', name: 'Gốm Sứ',    icon: '🏺', base: 1300 },
  { id: 'spice',   name: 'Gia Vị',    icon: '🌶️', base: 2100 },
  { id: 'pearl',   name: 'Ngọc Trai', icon: '🦪', base: 3000 },
  { id: 'gold',    name: 'Vàng Thỏi', icon: '🪙', base: 4200 },
];
const GOOD_INDEX = Object.fromEntries(GOODS.map((g, i) => [g.id, i]));

// Mỗi hàng: [gợi ý tăng, tin tăng, gợi ý giảm, tin giảm]
const NEWS = {
  rice: [
    'Nghe nói đồng bằng Kim Hoàng sắp gặp đợt hạn hán dài ngày.',
    'Hạn hán thiêu rụi ruộng Kim Hoàng, lúa gạo khan hiếm, giá tăng vọt!',
    'Các lão nông Kim Hoàng đồn rằng năm nay được mùa lớn chưa từng có.',
    'Ruộng Kim Hoàng bội thu, lúa gạo chất đầy kho, giá rớt thê thảm.',
  ],
  herb: [
    'Một trận dịch cảm cúm lạ được báo cáo ở Thành Phong Vân.',
    'Dịch cúm lan rộng, thầy thuốc săn lùng thảo dược, giá tăng mạnh!',
    'Thương hội Đảo Mây vừa ký hiệp ước cho phép nhập thảo dược không giới hạn.',
    'Thảo dược Đảo Mây tràn vào cảng, giá thảo dược giảm sâu.',
  ],
  wood: [
    'Vương quốc Sa Thạch đang lên kế hoạch xây một hạm đội khổng lồ.',
    'Sa Thạch đóng hạm đội mới, gỗ lim cháy hàng, giá tăng cao!',
    'Học giả Thế Giới Mới vừa phát minh vật liệu xây dựng thay thế gỗ?',
    'Vật liệu mới được ứng dụng rộng rãi, nhu cầu gỗ giảm, giá cũng giảm theo.',
  ],
  peach: [
    'Có kẻ trộm lảng vảng quanh Vườn Đào Phương Nam mấy đêm nay.',
    'Vườn Đào Phương Nam bị trộm sạch, đào tiên khan hiếm, giá tăng!',
    'Vườn Đào Phương Nam vừa thuê thêm cả trăm thợ trồng cây.',
    'Vườn Đào tăng cường trồng trọt, sản lượng đào tăng, giá hạ.',
  ],
  salt: [
    'Bão lớn đang hình thành ngoài khơi các ruộng muối phía Đông.',
    'Bão cuốn trôi ruộng muối phía Đông, muối biển khan hiếm, giá tăng!',
    'Diêm dân phía Đông khoe vừa xây xong hệ thống phơi muối kiểu mới.',
    'Ruộng muối kiểu mới cho sản lượng gấp đôi, giá muối giảm.',
  ],
  coal: [
    'Có người thấy rồng lửa bay lượn gần Mỏ Hắc Thạch vào sáng sớm.',
    'Rồng lửa tấn công Mỏ Hắc Thạch, nguồn cung than sụt giảm, giá tăng vọt!',
    'Thợ mỏ Hắc Thạch thì thầm về một vỉa than khổng lồ vừa lộ ra.',
    'Vỉa than mới được khai thác, than đá tràn ngập thị trường, giá lao dốc.',
  ],
  tea: [
    'Các quý tộc Thành Phong Vân bắt đầu mê mẩn thú thưởng trà.',
    'Phong trào thưởng trà bùng nổ, Trà Sương cháy hàng, giá tăng mạnh!',
    'Đồi Trà Sương Mù vừa mở rộng thêm ba quả đồi mới.',
    'Đồi Trà thu hoạch rộ, trà dư thừa khắp chợ, giá giảm.',
  ],
  silk: [
    'Hoàng hậu Sa Thạch chuẩn bị tổ chức đại yến, cần may hàng ngàn bộ áo.',
    'Đại yến hoàng gia khiến tơ lụa khan hiếm, giá tăng vọt!',
    'Làng Dâu Tằm vừa nhân giống được loài tằm nhả tơ gấp ba.',
    'Tằm giống mới cho tơ dồi dào, tơ lụa rớt giá.',
  ],
  pottery: [
    'Một nhà sưu tầm giàu có đang tìm mua gốm sứ khắp nơi.',
    'Cơn sốt sưu tầm gốm sứ lan rộng, giá gốm tăng mạnh!',
    'Tin đồn: lô gốm sứ Làng Bạch Lam nhập về có mang lời nguyền.',
    'Lời nguyền gốm sứ lan truyền, không ai dám mua, giá gốm giảm sâu.',
  ],
  spice: [
    'Đoàn thuyền chở gia vị từ Quần Đảo Hương nghe nói gặp cướp biển.',
    'Cướp biển chặn đường Quần Đảo Hương, gia vị khan hiếm, giá tăng!',
    'Quần Đảo Hương vừa mở thêm tuyến thương thuyền mới.',
    'Tuyến thương thuyền mới chở gia vị ồ ạt, giá gia vị giảm.',
  ],
  pearl: [
    'Các tiểu thư Phong Vân rủ nhau đeo trang sức ngọc trai trong lễ hội.',
    'Lễ hội trang sức khiến ngọc trai cháy hàng, giá tăng vọt!',
    'Ngư dân phát hiện một bãi trai ngọc rộng lớn gần Hải Đảo Lam.',
    'Bãi trai ngọc được khai thác, ngọc trai tràn chợ, giá giảm.',
  ],
  gold: [
    'Ngân khố Sa Thạch được cho là đang cạn kiệt vàng dự trữ.',
    'Sa Thạch thu mua vàng ồ ạt để cứu ngân khố, giá vàng tăng mạnh!',
    'Đội thám hiểm phát hiện cát vàng lấp lánh ở một con sông xa xôi.',
    'Dòng Sông Vàng được khai thác, vàng dư thừa, giá vàng giảm.',
  ],
};

const CALM_NEWS = [
  'Trời yên biển lặng, các thương thuyền cập cảng đúng hẹn.',
  'Chợ cảng hôm nay đông vui, giá cả ổn định.',
  'Hải âu bay rợp trời, ngư dân bảo mai trời đẹp.',
  'Thương hội nhắc nhở: buôn bán cẩn thận, đừng tin đồn vội.',
  'Một nhóm nghệ sĩ rong biểu diễn trên bến tàu, khách qua lại tấp nập.',
  'Cảng vụ vừa sửa xong cầu tàu số 3.',
  'Chưa có tin tức gì đặc biệt.',
];

const SHIP_NAMES = ['Hải Âu', 'Sóng Bạc', 'Gió Nam', 'Kim Long', 'Bạch Tuộc', 'Trăng Khuyết', 'Thiên Nga', 'Sao Mai',
  'Cá Voi Xanh', 'Hồng Hạc', 'Lam Ngọc', 'Phong Ba', 'Hải Đăng', 'Rạng Đông', 'Hoàng Hôn', 'Sư Tử Biển'];
const SHIP_COLORS = ['#e94f37', '#2d9cdb', '#27ae60', '#f2c94c', '#9b51e0', '#eb5757', '#56ccf2', '#f2994a'];

const AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐙', '🦉', '🐧', '🐨', '🦁', '🐳', '🦜', '🐻'];
// Cửa hàng chân dung: avatar đầu tiên miễn phí (mặc định). tier để dành cho avatar cao cấp sau này.
const AVATAR_PRICE = 200;
const AVATAR_SHOP = [
  { icon: '🦊', name: 'Cáo Lém Lỉnh', price: 0 },
  { icon: '🐼', name: 'Gấu Trúc Ham Ăn', price: AVATAR_PRICE },
  { icon: '🐯', name: 'Hổ Biển', price: AVATAR_PRICE },
  { icon: '🐸', name: 'Ếch Phú Ông', price: AVATAR_PRICE },
  { icon: '🐙', name: 'Bạch Tuộc Tám Tay', price: AVATAR_PRICE },
  { icon: '🦉', name: 'Cú Thông Thái', price: AVATAR_PRICE },
  { icon: '🐧', name: 'Cánh Cụt Thủy Thủ', price: AVATAR_PRICE },
  { icon: '🐨', name: 'Koala Ngái Ngủ', price: AVATAR_PRICE },
  { icon: '🦁', name: 'Sư Tử Thương Hội', price: AVATAR_PRICE },
  { icon: '🐳', name: 'Cá Voi Đại Dương', price: AVATAR_PRICE },
  { icon: '🦜', name: 'Vẹt Hải Tặc', price: AVATAR_PRICE },
  { icon: '🐻', name: 'Gấu Nâu Bến Cảng', price: AVATAR_PRICE },
];
const DEFAULT_AVATAR = AVATAR_SHOP[0].icon;

// Các cấp nâng cấp Cảng & Đảo (mua tuần tự bằng vàng)
const HARBOR_LEVELS = [
  { name: 'Bến Cá Nhỏ', cost: 0, icon: '🛶', ship: '#e94f37',
    perks: ['Cầu tàu gỗ, sạp trái cây', 'Đảo hải đăng nhỏ', 'Thị trấn trên đồi'] },
  { name: 'Cảng Thương Mại', cost: 200, icon: '⛵', ship: '#2d9cdb',
    perks: ['Bờ kè đá, nhà kho hàng hóa', 'Cối xay gió trên đồi', 'Vườn hoa & bến thuyền trên đảo'] },
  { name: 'Cảng Hoàng Gia', cost: 500, icon: '🏰', ship: '#7a4fd0',
    perks: ['Sân đá lát, thảm đỏ, cờ hoàng gia', 'Lâu đài trên đồi, hải đăng đá trắng', 'Đèn trời bay lên mỗi đêm'] },
  { name: 'Đế Đô Hải Cảng', cost: 1000, icon: '👑', ship: '#c9452f',
    perks: ['Sân cẩm thạch viền vàng, tượng mỏ neo vàng', 'Cung điện mái vòm vàng trên đảo', 'Pháo hoa rực rỡ mỗi đêm'] },
];

// Tên người chơi giả lập trong kênh chat: ghép từ các mảnh
const NAME_PARTS_A = ['Thuyen', 'Hai', 'Song', 'Gio', 'Bien', 'Cang', 'Tau', 'Ca', 'Ngoc', 'Vang', 'Muoi', 'Tra', 'Rong', 'Sao', 'Trang', 'Meo', 'Cun', 'Lao', 'Tieu', 'Dai'];
const NAME_PARTS_B = ['Truong', 'Tac', 'Bac', 'Xanh', 'Lon', 'Nho', 'Map', 'Beo', 'Lanh', 'Dien', 'Ngau', 'Chill', 'Pro', 'Vip', 'Kute', 'Buon', 'Gia', 'Dang', 'Loc', 'Phat'];

const BOT_NAMES = ['ThuyenTruongMeo', 'HaiTacBeo', 'BaChuSongNuoc', 'TieuThuongGia', 'LaoNgu99', 'SongDuSoi',
  'DaiGiaPhoCang', 'CoBeBanMuoi', 'Knight_Of_Sea', 'BuonTheoTinDon', 'MinhRau', 'TraSuaHaiDang', 'GioBien',
  'PhuThuyGom', 'VuaGiaVi', 'ChuTauNhoNho', 'LinhLuuLac', 'DuaHauDo', 'TungLamCaVoi', 'AnhBaGo'];

const TIPS = [
  'Chú ý "Tin đồn" — tàu sau thường sẽ chứng minh nó đúng hay sai.',
  'Hàng tàu không mua sẽ chỉ bán được 25% giá — đừng ôm hàng quá lâu.',
  'Kho đầy? Nâng cấp kho để chở được nhiều hàng hơn.',
  'Tàu rời bến rồi mới chọn hàng là trễ đấy!',
  'Tin tức hằng ngày phản ánh giá của chính chuyến tàu đang cập bến.',
  'Hết trận, hàng còn trong kho sẽ bị thanh lý với 25% giá.',
  'Giá nắm giữ là giá vốn trung bình của bạn.',
  'Luyện tập không mất lượt và có thể gọi tàu tiếp theo sớm.',
  'Phím tắt: Enter để xác nhận, Esc để đóng hộp thoại.',
];

const CHAT_LINES = [
  'có ai biết tàu 5 hay chở gì ko', 'hôm qua lên được Vàng rồi 😎', 'than đá lên x10 luôn ae ơi',
  'tin đồn gốm sứ toàn lừa', 'ai pt cách chơi cho newbie với', 'kho 100 ít quá', 'vào trận thôi',
  'mua đáy bán đỉnh là được', 'vừa top 1 xong hehe', 'đừng ôm hàng tới cuối trận nha', 'ngọc trai đang rẻ',
  'chúc ae may mắn', 'gg', 'ai chơi xếp hạng ko', 'cày lượt nốt rồi ngủ', 'gia vị giá cao quá', 'lần đầu chơi, hay ghê',
  'vừa mở con cú, đẹp xỉu 🦉', 'cày vàng mua con cá voi thôi', 'ai có mẹo đọc tin đồn ko', 'tin đồn rồng lửa là múc than liền',
  'tàu cuối nhớ bán hết hàng nha', 'mình ôm vàng thỏi tới cuối, lỗ sml 😭', 'hôm nay bot nào cũng gắt', 'trận vừa rồi top 2 tiếc ghê',
  'nâng kho sớm có lợi ko mn', 'lúa gạo rẻ mà x5 là ngon', '5 lượt/ngày ít quá', 'kim cương đông người chưa', 'ai bạch kim chưa',
  'gốm sứ lời nguyền lần nào cũng thật', 'mai thi mà vẫn ngồi đây 🥲', 'tối nay leo hạng', 'ae nghĩ tơ lụa sắp lên ko',
  'chill thôi chứ thua hoài', 'mua nhầm 100 muối rồi', 'đừng all-in 1 món nha newbie', 'có ai giống mình toàn về hạng 4 ko',
  'vừa ăn x8 than đá 🔥', 'gió biển mát quá', 'chơi luyện tập trước đi bạn mới', 'tàu Kim Long hay bán đồ ngon',
  'ai mở hết avatar chưa', 'con vẹt hải tặc nhìn ngầu thật', 'thứ 2 reset mùa à', 'cho xin cách lên vàng', 'top 1 mà lãi có 20k',
  'đang 2 ván top 1 liên tiếp 😎', 'mạng lag quá', 'đói rồi đi ăn đã', 'ai rảnh đấu ko', 'vào thôi vào thôi',
  'hôm nay mình đen quá', 'trà sương lên 3 lần liền', 'tin giả nhiều thật', 'ngọc trai rớt giá rồi ae ơi', 'kkk',
  '😂😂😂', '🤣', '👍', '🔥🔥', 'hehe', 'oke', 'ae ngủ ngon', 'gm ae ☀️',
];

// Đoạn hội thoại ngắn giữa 2–3 người (A, B, C là vai)
const CHAT_CONVOS = [
  [['A', 'ai biết tin đồn có đúng không vậy'], ['B', 'khoảng 3/4 là đúng á'], ['A', 'vậy cũng đáng múc'], ['C', 'đừng all-in là được']],
  [['A', 'vừa top 1 nè ae 🎉'], ['B', 'gg'], ['C', 'bao nhiêu xu vậy'], ['A', 'gần 400k'], ['B', 'trâu thế']],
  [['A', 'con avatar nào đẹp nhất mn'], ['B', 'cá voi 🐳'], ['C', 'vẹt hải tặc mới chất'], ['A', 'để cày vàng mua cả hai']],
  [['A', 'ai có mẹo không'], ['B', 'mua theo tin đồn tăng, bán ở tàu sau'], ['C', 'với nhớ tàu cuối bán sạch kho'], ['A', 'tks ae 🙏']],
  [['A', 'ra tàu bán than lời x6 😎'], ['B', 'than lúc nào cũng có rồng'], ['A', 'rồng là bạn của dân buôn than']],
  [['A', 'mình mới chơi'], ['B', 'chào bạn mới 👋'], ['C', 'chơi luyện tập vài ván cho quen nha'], ['A', 'oke cảm ơn']],
  [['A', 'kho 100 hay nâng lên luôn?'], ['B', 'cuối game tiền nhiều thì nâng'], ['C', 'đầu game nâng là phí tiền']],
  [['A', 'bot ở bậc vàng gắt thật'], ['B', 'lên cao nó đọc tin chuẩn lắm'], ['A', 'vậy phải đọc tin nhanh hơn bot thôi']],
  [['A', 'ai còn lượt xếp hạng ko'], ['B', 'còn 2'], ['C', 'hết rồi, mai chơi tiếp'], ['B', 'vào cùng đi']],
  [['A', 'tin "sông vàng" là vàng giảm hả'], ['B', 'ừ, phát hiện mỏ thì giảm'], ['A', 'thế mà mình mua cả đống 😭'], ['C', 'kkk']],
];

// Phản hồi khi người chơi nhắn (khớp theo từ khóa)
const CHAT_REPLIES = [
  { keys: ['chào', 'hello', 'hi', 'xin chào', 'alo'], lines: ['chào @ 👋', 'hello @', 'chào bạn @', 'hi @, chơi vui nha'] },
  { keys: ['mẹo', 'cách', 'giúp', 'hướng dẫn', 'help', 'sao'], lines: ['@ đọc tin đồn rồi mua trước 1 tàu', '@ tàu cuối nhớ bán hết', '@ hàng tàu ko mua chỉ được 25% đó', '@ đừng tin hết tin đồn nhé'] },
  { keys: ['top', 'thắng', 'win', 'nhất'], lines: ['gg @ 🔥', 'đỉnh vậy @', '@ pro quá', 'chúc mừng @ 🎉'] },
  { keys: ['thua', 'lỗ', 'đen', 'chán'], lines: ['@ ván sau gỡ', 'ai cũng có lúc đó @', '@ nghỉ tí rồi chơi tiếp', 'cố lên @ 💪'] },
  { keys: ['avatar', 'avt', 'chân dung', 'vàng'], lines: ['@ cày top 1 là có vàng mở avatar', '@ 200 vàng một con đó', '@ mình thích con cú'] },
  { keys: ['than', 'gốm', 'trà', 'muối', 'lúa', 'gạo', 'ngọc', 'tơ', 'gia vị', 'đào', 'gỗ', 'thảo dược'], lines: ['@ món đó hên xui lắm', '@ nhớ xem tin đồn', '@ mình hay lời món đó', '@ cẩn thận tin giả nhé'] },
  { keys: ['?'], lines: ['@ mình cũng ko chắc', 'hỏi khó vậy @', '@ thử là biết 😆'] },
];
const CHAT_GENERIC_REPLIES = ['@ chuẩn', 'ok @', '@ đồng ý', 'haha @', '@ 👍', 'vào trận đi @', '@ chơi chung không'];
