import type { CategoryId } from './products'

export type PromotionGroupId =
  | 'all'
  | 'laptop'
  | 'pc-gaming'
  | 'monitor'
  | 'components'
  | 'gear'
  | 'smart'

export interface PromotionGroup {
  id: PromotionGroupId
  label: string
}

export const PROMOTION_GROUPS: PromotionGroup[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'laptop', label: 'Laptop' },
  { id: 'pc-gaming', label: 'PC Gaming' },
  { id: 'monitor', label: 'Màn hình' },
  { id: 'components', label: 'Linh kiện PC' },
  { id: 'gear', label: 'Gaming Gear' },
  { id: 'smart', label: 'Thiết bị thông minh' },
]

export interface PromotionItem {
  id: string
  title: string
  summary: string
  group: Exclude<PromotionGroupId, 'all'>
  groupLabel: string
  badge: 'Giảm giá' | 'Quà tặng' | 'Combo ưu đãi' | 'HSSV'
  highlight: string
  period: string
  image: string
  targetRoute: string
  targetLabel: string
  matchCategories: CategoryId[]
  highlights: string[]
}

export const PROMOTIONS: PromotionItem[] = [
  {
    id: 'back-to-campus-laptop',
    title: 'Back to Campus — Ưu đãi Laptop Sinh viên & Văn phòng giảm đến 15%',
    summary:
      'Áp dụng cho các dòng laptop mỏng nhẹ ASUS Zenbook, Lenovo IdeaPad và Dell Inspiron phục vụ học tập, làm việc.',
    group: 'laptop',
    groupLabel: 'Laptop',
    badge: 'HSSV',
    highlight: 'Giảm đến 15%',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-laptop-campus.jpg',
    targetRoute: '/laptop-phu-kien?category=laptop',
    targetLabel: 'Xem tất cả Laptop',
    matchCategories: ['laptop'],
    highlights: [
      'Giảm trực tiếp vào giá niêm yết cho các mẫu laptop học tập & văn phòng.',
      'Hỗ trợ kiểm tra cấu hình và cài đặt phần mềm văn phòng cơ bản.',
      'Bảo hành chính hãng và hỗ trợ đổi mới theo chính sách mẫu của JATech.',
    ],
  },
  {
    id: 'nang-cap-pc-toi-uu',
    title: 'Nâng cấp PC tối ưu chi phí — Giảm sâu CPU, VGA & RAM DDR5',
    summary:
      'Tiết kiệm ngay khi nâng cấp bộ vi xử lý Intel Core thế hệ mới, card đồ họa RTX và bộ nhớ DDR5 tốc độ cao.',
    group: 'components',
    groupLabel: 'Linh kiện PC',
    badge: 'Giảm giá',
    highlight: 'Tiết kiệm đến 2.000.000đ',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-upgrade.jpg',
    targetRoute: '/linh-kien-pc',
    targetLabel: 'Khám phá Linh kiện PC',
    matchCategories: ['cpu', 'gpu', 'ram', 'mainboard'],
    highlights: [
      'Áp dụng cho các linh kiện cốt lõi: CPU, VGA, RAM và Mainboard.',
      'Kiểm tra tương thích socket và công suất nguồn miễn phí qua công cụ Build PC.',
      'Hỗ trợ tư vấn nâng cấp từ cấu hình hiện có.',
    ],
  },
  {
    id: 'pc-gaming-rtx-combo',
    title: 'Build PC Gaming RTX Series — Tặng kèm gói lắp ráp & kiểm tra nhiệt độ',
    summary:
      'Chọn bộ PC Gaming lắp sẵn hoặc tự phối cấu hình theo ngân sách để nhận ưu đãi combo linh kiện đồng bộ.',
    group: 'pc-gaming',
    groupLabel: 'PC Gaming',
    badge: 'Combo ưu đãi',
    highlight: 'Ưu đãi Build PC',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-gaming.jpg',
    targetRoute: '/build-pc',
    targetLabel: 'Mở công cụ Build PC',
    matchCategories: ['pc-gaming'],
    highlights: [
      'Lắp ráp đi dây gọn gàng và kiểm tra ổn định trước khi bàn giao.',
      'Tối ưu hiệu năng/giá thành cho nhu cầu Gaming Full HD và 2K.',
      'Dễ dàng nâng cấp thêm SSD hoặc RAM ngay trong trang Build PC.',
    ],
  },
  {
    id: 'man-hinh-gaming-do-hoa',
    title: 'Tuần lễ Màn hình Gaming 180Hz–240Hz & Màn hình Đồ họa 2K',
    summary:
      'Trải nghiệm tần số quét cao và tấm nền IPS chuẩn màu với mức giá ưu đãi dành cho game thủ và nhà sáng tạo.',
    group: 'monitor',
    groupLabel: 'Màn hình',
    badge: 'Giảm giá',
    highlight: 'Giảm đến 1.000.000đ',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-monitor-gaming.jpg',
    targetRoute: '/laptop-phu-kien?category=monitor',
    targetLabel: 'Xem Màn hình',
    matchCategories: ['monitor'],
    highlights: [
      'Đa dạng kích thước 24 inch, 27 inch Full HD và WQHD.',
      'Hỗ trợ kiểm tra điểm ảnh và xuất hình DisplayPort / HDMI.',
      'Phù hợp cho cả góc làm việc từ xa lẫn thi đấu eSports.',
    ],
  },
  {
    id: 'chuot-ban-phim-khong-day',
    title: 'Combo Gaming Gear Không Dây — Chuột siêu nhẹ & Bàn phím cơ Hotswap',
    summary:
      'Nâng cấp góc máy gọn gàng với các mẫu chuột gaming wireless và bàn phím cơ custom giảm giá đặc biệt.',
    group: 'gear',
    groupLabel: 'Gaming Gear',
    badge: 'Combo ưu đãi',
    highlight: 'Giảm đến 13%',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-gaming-gear.jpg',
    targetRoute: '/laptop-phu-kien?category=peripherals',
    targetLabel: 'Xem Gaming Gear',
    matchCategories: ['peripherals'],
    highlights: [
      'Tích hợp kết nối 3 Mode (2.4GHz, Bluetooth, USB-C) linh hoạt.',
      'Độ trễ thấp, pin dùng nhiều ngày cho cả làm việc và chơi game.',
      'Nhiều tùy chọn switch êm ái và layout 60%, 75%, TKL.',
    ],
  },
  {
    id: 'thiet-bi-thong-minh-deo',
    title: 'Thiết bị thông minh đeo tay & kính — Ưu đãi đồng hồ & kính AI',
    summary:
      'Khám phá smartwatch theo dõi sức khỏe và kính thông minh Ray-Ban Meta với mức giá trải nghiệm tốt hơn.',
    group: 'smart',
    groupLabel: 'Thiết bị thông minh',
    badge: 'Giảm giá',
    highlight: 'Ưu đãi đặc biệt',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-smart-devices.jpg',
    targetRoute: '/laptop-phu-kien?category=smartwatch',
    targetLabel: 'Xem Thiết bị thông minh',
    matchCategories: ['smartwatch', 'smartglasses'],
    highlights: [
      'Theo dõi nhịp tim, giấc ngủ và luyện tập thể thao hằng ngày.',
      'Kết nối nhanh với điện thoại iOS và Android.',
      'Thiết kế hiện đại, phù hợp sử dụng liên tục cả ngày.',
    ],
  },
  {
    id: 'laptop-workstation-creator',
    title: 'Laptop Workstation & Creator — Tặng kèm balo & chuột không dây',
    summary:
      'Ưu đãi dành riêng cho kỹ sư, lập trình viên và nhà thiết kế khi chọn mua laptop hiệu năng cao.',
    group: 'laptop',
    groupLabel: 'Laptop',
    badge: 'Quà tặng',
    highlight: 'Tặng phụ kiện',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-laptop-workstation.jpg',
    targetRoute: '/laptop-phu-kien?category=laptop',
    targetLabel: 'Xem Laptop Workstation',
    matchCategories: ['laptop'],
    highlights: [
      'Trang bị màn hình độ phủ màu cao, RAM 16GB–32GB và SSD NVMe tốc độ cao.',
      'Tặng kèm túi chống sốc hoặc chuột văn phòng (minh họa).',
      'Hỗ trợ trả góp và xuất hóa đơn theo quy trình chuẩn.',
    ],
  },
  {
    id: 'vga-rtx-50-series',
    title: 'Card đồ họa RTX 40 & RTX 50 Series — Hiệu năng Ray Tracing vượt trội',
    summary:
      'Sở hữu GPU thế hệ mới từ ASUS, Gigabyte, MSI, Colorful và PNY với mức giá cạnh tranh.',
    group: 'components',
    groupLabel: 'Linh kiện PC',
    badge: 'Giảm giá',
    highlight: 'Giảm đến 7%',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-vga-rtx.jpg',
    targetRoute: '/linh-kien-pc?category=gpu',
    targetLabel: 'Xem Card đồ họa (VGA)',
    matchCategories: ['gpu'],
    highlights: [
      'Hỗ trợ DLSS và dựng hình AI tăng tốc quy trình sáng tạo nội dung.',
      'Tản nhiệt 2 quạt và 3 quạt tối ưu luồng gió cho mọi kích thước case.',
      'Có sẵn gợi ý công suất nguồn khuyến nghị rõ ràng trên từng thẻ sản phẩm.',
    ],
  },
  {
    id: 'goc-lam-viec-tu-xa',
    title: 'Góc làm việc từ xa — Màn hình 27 inch kết hợp chuột công thái học',
    summary:
      'Giải pháp tối ưu tư thế và năng suất làm việc tại nhà với bộ đôi màn hình sắc nét và chuột đa thiết bị.',
    group: 'monitor',
    groupLabel: 'Màn hình',
    badge: 'Combo ưu đãi',
    highlight: 'Tiết kiệm đến 13%',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-workspace-combo.jpg',
    targetRoute: '/laptop-phu-kien?category=monitor',
    targetLabel: 'Xem thiết bị làm việc',
    matchCategories: ['monitor', 'peripherals'],
    highlights: [
      'Giảm mỏi mắt với công nghệ chống nhấp nháy và lọc ánh sáng xanh.',
      'Chuột kết nối đa thiết bị chuyển đổi nhanh giữa Laptop và PC.',
      'Phù hợp không gian bàn làm việc hiện đại, tối giản.',
    ],
  },
  {
    id: 'ssd-ram-tang-toc',
    title: 'Nâng cấp tốc độ hệ thống — SSD NVMe Gen4 & Kit RAM DDR5 giảm giá',
    summary:
      'Khởi động Windows và tải ứng dụng chỉ trong vài giây với ổ cứng SSD PCIe 4.0 và RAM DDR5 tản nhiệt.',
    group: 'components',
    groupLabel: 'Linh kiện PC',
    badge: 'Giảm giá',
    highlight: 'Giá tốt mỗi ngày',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-upgrade.jpg',
    targetRoute: '/linh-kien-pc?category=storage',
    targetLabel: 'Xem SSD & RAM',
    matchCategories: ['storage', 'ram'],
    highlights: [
      'Tốc độ đọc ghi vượt trội cho render video, lập trình và gaming.',
      'Tương thích rộng rãi với các mainboard Intel và AMD mới nhất.',
      'Dễ dàng chọn dung lượng 500GB, 1TB, 2TB hoặc kit 32GB.',
    ],
  },
  {
    id: 'nguon-case-tan-nhiet',
    title: 'Nguồn 80 Plus Gold & Vỏ Case Airflow — Bảo vệ dàn PC bền bỉ',
    summary:
      'Đảm bảo dòng điện ổn định và nhiệt độ mát mẻ cho cấu hình cao cấp với PSU chuẩn ATX 3.0 và case mặt lưới.',
    group: 'components',
    groupLabel: 'Linh kiện PC',
    badge: 'Combo ưu đãi',
    highlight: 'Ổn định & Bền bỉ',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-gaming.jpg',
    targetRoute: '/linh-kien-pc?category=psu-case-cooling',
    targetLabel: 'Xem Nguồn & Case',
    matchCategories: ['psu-case-cooling'],
    highlights: [
      'Công suất từ 550W đến 1000W đáp ứng từ PC phổ thông đến RTX cao cấp.',
      'Thiết kế Full Modular giúp đi dây gọn gàng, tăng lưu thông khí.',
      'Case hỗ trợ lắp tản nhiệt nước AIO 240mm/360mm.',
    ],
  },
  {
    id: 'chuot-gaming-esports',
    title: 'Chuột Gaming eSports — Cảm biến 25.600–36.000 DPI siêu chính xác',
    summary:
      'Trọng lượng siêu nhẹ chỉ từ 54g giúp vẩy chuột nhanh và chuẩn xác trong các tựa game FPS cạnh tranh.',
    group: 'gear',
    groupLabel: 'Gaming Gear',
    badge: 'Giảm giá',
    highlight: 'Giảm đến 400.000đ',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-gaming-gear.jpg',
    targetRoute: '/laptop-phu-kien?category=peripherals',
    targetLabel: 'Xem Chuột Gaming',
    matchCategories: ['peripherals'],
    highlights: [
      'Trang bị cảm biến quang học cao cấp từ Logitech và ASUS ROG.',
      'Switch độ bền cao, phản hồi click rõ ràng, không double-click.',
      'Pin sạc nhanh qua USB-C cho thời gian sử dụng dài.',
    ],
  },
  {
    id: 'pc-do-hoa-render',
    title: 'PC Đồ họa & AI Workstation — Cấu hình đa nhân tối ưu Blender, Premiere',
    summary:
      'Xử lý mượt mà các tác vụ dựng phim 4K, kiến trúc 3D và huấn luyện mô hình AI cục bộ.',
    group: 'pc-gaming',
    groupLabel: 'PC Gaming',
    badge: 'Combo ưu đãi',
    highlight: 'Tối ưu Workstation',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-gaming.jpg',
    targetRoute: '/linh-kien-pc?category=pc-gaming',
    targetLabel: 'Xem dàn PC hiệu năng cao',
    matchCategories: ['pc-gaming', 'cpu'],
    highlights: [
      'Kết hợp CPU nhiều nhân luồng cùng GPU dung lượng VRAM lớn.',
      'Tối ưu tản nhiệt để vận hành liên tục ở tải cao.',
      'Tùy biến linh kiện linh hoạt theo phần mềm chuyên ngành.',
    ],
  },
  {
    id: 'kinh-thong-minh-rayban-meta',
    title: 'Kính thông minh Ray-Ban Meta — Ghi hình góc nhìn thứ nhất & Audio mở',
    summary:
      'Trải nghiệm công nghệ đeo thế hệ mới với micro lọc ồn, loa tích hợp gọn nhẹ và thiết kế thời trang.',
    group: 'smart',
    groupLabel: 'Thiết bị thông minh',
    badge: 'Quà tặng',
    highlight: 'Phiên bản nổi bật',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-smart-devices.jpg',
    targetRoute: '/laptop-phu-kien?category=smartglasses',
    targetLabel: 'Xem Kính thông minh',
    matchCategories: ['smartglasses'],
    highlights: [
      'Chụp ảnh, quay video nhanh bằng thao tác chạm hoặc giọng nói.',
      'Hộp sạc di động nhỏ gọn tiện lợi khi di chuyển.',
      'Kiểu dáng Wayfarer cổ điển dễ phối đồ hằng ngày.',
    ],
  },
  {
    id: 'man-hinh-esports-240hz',
    title: 'Màn hình eSports 240Hz–360Hz — Phản hồi 0.5ms mượt từng khung hình',
    summary:
      'Loại bỏ hiện tượng xé hình và bóng mờ, mang lại lợi thế rõ rệt trong các pha giao tranh tốc độ cao.',
    group: 'monitor',
    groupLabel: 'Màn hình',
    badge: 'Giảm giá',
    highlight: 'Chuẩn thi đấu eSports',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-monitor-gaming.jpg',
    targetRoute: '/laptop-phu-kien?category=monitor',
    targetLabel: 'Xem Màn hình eSports',
    matchCategories: ['monitor'],
    highlights: [
      'Hỗ trợ Adaptive Sync tương thích cả NVIDIA G-Sync và AMD FreeSync.',
      'Chân đế công thái học xoay, nâng hạ linh hoạt.',
      'Tích hợp sẵn cổng HDMI 2.1 và DisplayPort 1.4.',
    ],
  },
  {
    id: 'cpu-intel-amd-uu-dai',
    title: 'CPU Intel Core & AMD Ryzen — Sức mạnh xử lý đơn nhân & đa nhân',
    summary:
      'Lựa chọn bộ vi xử lý phù hợp từ phân khúc phổ thông đến cao cấp kèm tư vấn mainboard tương thích.',
    group: 'components',
    groupLabel: 'Linh kiện PC',
    badge: 'Giảm giá',
    highlight: 'Giá tốt khi build kèm Main',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-pc-upgrade.jpg',
    targetRoute: '/linh-kien-pc?category=cpu',
    targetLabel: 'Xem CPU',
    matchCategories: ['cpu', 'mainboard'],
    highlights: [
      'Đầy đủ socket LGA1700, LGA1851 và AM5 thế hệ mới.',
      'Hiệu năng ổn định cho chơi game, stream và lập trình.',
      'Kiểm tra tương thích tự động trong công cụ Build PC.',
    ],
  },
  {
    id: 'laptop-gaming-rtx-series',
    title: 'Laptop Gaming RTX — Chiến mượt game AAA & Đồ họa di động',
    summary:
      'Sức mạnh GPU rời NVIDIA GeForce RTX kết hợp màn hình 144Hz–165Hz trong thân máy gọn nhẹ.',
    group: 'laptop',
    groupLabel: 'Laptop',
    badge: 'Combo ưu đãi',
    highlight: 'Hiệu năng di động',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-laptop-workstation.jpg',
    targetRoute: '/laptop-phu-kien?category=laptop',
    targetLabel: 'Xem Laptop Gaming',
    matchCategories: ['laptop'],
    highlights: [
      'Hệ thống tản nhiệt 2 quạt giữ xung nhịp ổn định khi chơi game dài.',
      'Đầy đủ cổng kết nối USB-C, HDMI, LAN RJ45 tiện lợi.',
      'Dễ dàng nâng cấp thêm RAM và ổ cứng SSD M.2.',
    ],
  },
  {
    id: 'dong-ho-thong-minh-the-thao',
    title: 'Đồng hồ thông minh GPS & Pin dài — Đồng hành luyện tập mỗi ngày',
    summary:
      'Theo dõi chính xác quãng đường chạy bộ, nhịp tim, SpO2 và nhận thông báo thông minh ngay trên cổ tay.',
    group: 'smart',
    groupLabel: 'Thiết bị thông minh',
    badge: 'Giảm giá',
    highlight: 'Pin lên đến 14 ngày',
    period: 'Đến 31/12/2026 (Minh họa)',
    image: '/images/promos/promo-smart-devices.jpg',
    targetRoute: '/laptop-phu-kien?category=smartwatch',
    targetLabel: 'Xem Đồng hồ thông minh',
    matchCategories: ['smartwatch'],
    highlights: [
      'Màn hình AMOLED sắc nét, hiển thị rõ ngoài trời nắng.',
      'Kháng nước chuẩn 5ATM phù hợp bơi lội và vận động ngoài trời.',
      'Nhiều mặt đồng hồ và dây đeo thay thế linh hoạt.',
    ],
  },
]
