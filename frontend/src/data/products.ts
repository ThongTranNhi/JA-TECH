import { EXPANDED_PRODUCTS } from './catalogExpansion'
import { BRAND_PRODUCTS } from './brandProducts'
import { LAPTOP_CATALOG_PRODUCTS } from './laptopCatalogProducts'

export type CategoryId =
  | 'pc-gaming'
  | 'cpu'
  | 'gpu'
  | 'mainboard'
  | 'ram'
  | 'storage'
  | 'psu-case-cooling'
  | 'laptop'
  | 'monitor'
  | 'peripherals'
  | 'smartwatch'
  | 'smartglasses'

export type NeedId =
  | 'gaming'
  | 'office-study'
  | 'creator'
  | 'student-laptop'
  | 'remote-work'
  | 'pc-upgrade'

export interface ProductVariant {
  id: string
  label: string
  priceDelta: number
}

export interface Product {
  id: string
  dbId?: string
  slug: string
  name: string
  brand: string
  category: CategoryId
  categoryName?: string
  categoryGroup: 'pc-parts' | 'laptop-accessories' | 'smart-devices'
  needs: NeedId[]
  shortSpec: string
  specs: Record<string, string>
  price: number
  originalPrice?: number
  rating: number
  reviewCount: number
  stockStatus: 'Còn hàng (mẫu)' | 'Số lượng giới hạn (mẫu)' | 'Còn hàng' | 'Hết hàng'
  tags: ('bestseller' | 'new' | 'deal')[]
  dealCampaign?: string
  dealExpiry?: string
  variants?: ProductVariant[]
  image: string
  imageLarge?: string
  description: string
  warrantyPlaceholder: string
}

export interface CategoryMeta {
  id: CategoryId
  name: string
  shortName: string
  group: 'pc-parts' | 'laptop-accessories' | 'smart-devices'
  description: string
  route: string
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'pc-gaming',
    name: 'PC Gaming & Lắp sẵn',
    shortName: 'PC Gaming',
    group: 'pc-parts',
    description: 'Bộ PC gaming, đồ họa và văn phòng lắp sẵn tối ưu sẵn cấu hình.',
    route: '/linh-kien-pc?category=pc-gaming',
  },
  {
    id: 'cpu',
    name: 'CPU — Bộ vi xử lý',
    shortName: 'CPU',
    group: 'pc-parts',
    description: 'Intel Core & AMD Ryzen cho học tập, gaming và đồ họa.',
    route: '/linh-kien-pc?category=cpu',
  },
  {
    id: 'gpu',
    name: 'Card đồ họa (GPU)',
    shortName: 'Card đồ họa',
    group: 'pc-parts',
    description: 'Sức mạnh xử lý hình ảnh, game và dựng phim.',
    route: '/linh-kien-pc?category=gpu',
  },
  {
    id: 'mainboard',
    name: 'Bo mạch chủ',
    shortName: 'Bo mạch chủ',
    group: 'pc-parts',
    description: 'Nền tảng kết nối ổn định cho socket LGA1700 và AM5.',
    route: '/linh-kien-pc?category=mainboard',
  },
  {
    id: 'ram',
    name: 'RAM — Bộ nhớ trong',
    shortName: 'RAM',
    group: 'pc-parts',
    description: 'DDR4 & DDR5 bus cao giúp đa nhiệm mượt mà.',
    route: '/linh-kien-pc?category=ram',
  },
  {
    id: 'storage',
    name: 'SSD và ổ cứng',
    shortName: 'SSD & Ổ cứng',
    group: 'pc-parts',
    description: 'NVMe Gen4 tốc độ cao và ổ cứng lưu trữ dung lượng lớn.',
    route: '/linh-kien-pc?category=storage',
  },
  {
    id: 'psu-case-cooling',
    name: 'Nguồn, vỏ máy và tản nhiệt',
    shortName: 'Nguồn, Case, Tản',
    group: 'pc-parts',
    description: 'Nguồn chuẩn 80+ Bronze/Gold, vỏ thoáng khí và tản nhiệt.',
    route: '/linh-kien-pc?category=psu-case-cooling',
  },
  {
    id: 'laptop',
    name: 'Laptop',
    shortName: 'Laptop',
    group: 'laptop-accessories',
    description: 'Laptop mỏng nhẹ cho sinh viên, văn phòng và kỹ thuật.',
    route: '/laptop-phu-kien?category=laptop',
  },
  {
    id: 'monitor',
    name: 'Màn hình',
    shortName: 'Màn hình',
    group: 'laptop-accessories',
    description: 'Màn hình IPS chuẩn màu, tần số quét cao cho làm việc và giải trí.',
    route: '/laptop-phu-kien?category=monitor',
  },
  {
    id: 'peripherals',
    name: 'Bàn phím, chuột, tai nghe & phụ kiện',
    shortName: 'Phụ kiện',
    group: 'laptop-accessories',
    description: 'Thiết bị ngoại vi công thái học cho góc làm việc gọn gàng.',
    route: '/laptop-phu-kien?category=peripherals',
  },
  {
    id: 'smartwatch',
    name: 'Đồng hồ thông minh',
    shortName: 'Đồng hồ thông minh',
    group: 'smart-devices',
    description: 'Theo dõi sức khỏe, thông báo và tập luyện hằng ngày.',
    route: '/laptop-phu-kien?category=smartwatch',
  },
  {
    id: 'smartglasses',
    name: 'Kính mắt thông minh',
    shortName: 'Kính mắt thông minh',
    group: 'smart-devices',
    description: 'Âm thanh mở, trợ lý rảnh tay và quay chụp tiện lợi.',
    route: '/laptop-phu-kien?category=smartglasses',
  },
]

export interface NeedMeta {
  id: NeedId
  title: string
  subtitle: string
  budgetHint: string
  route: string
}

export const NEEDS: NeedMeta[] = [
  {
    id: 'gaming',
    title: 'PC Gaming',
    subtitle: 'Tối ưu FPS, tản nhiệt mát và dễ nâng cấp sau này.',
    budgetHint: 'Từ ~15 triệu (mẫu)',
    route: '/linh-kien-pc?need=gaming',
  },
  {
    id: 'office-study',
    title: 'PC Học tập & Văn phòng',
    subtitle: 'Vận hành êm ái, tiết kiệm điện, đa nhiệm ổn định.',
    budgetHint: 'Từ ~9 triệu (mẫu)',
    route: '/linh-kien-pc?need=office-study',
  },
  {
    id: 'creator',
    title: 'PC Sáng tạo nội dung',
    subtitle: 'CPU đa nhân, RAM 32GB+ và GPU tăng tốc render.',
    budgetHint: 'Từ ~25 triệu (mẫu)',
    route: '/linh-kien-pc?need=creator',
  },
  {
    id: 'student-laptop',
    title: 'Laptop cho sinh viên',
    subtitle: 'Gọn nhẹ mang đi học, pin lâu, gõ phím thoải mái.',
    budgetHint: 'Từ ~13 triệu (mẫu)',
    route: '/laptop-phu-kien?need=student-laptop',
  },
  {
    id: 'remote-work',
    title: 'Góc làm việc từ xa',
    subtitle: 'Màn hình lớn, webcam, tai nghe chống ồn và phụ kiện.',
    budgetHint: 'Gợi ý đồng bộ',
    route: '/laptop-phu-kien?need=remote-work',
  },
  {
    id: 'pc-upgrade',
    title: 'Nâng cấp PC hiện có',
    subtitle: 'Thêm RAM, đổi SSD NVMe hoặc nâng cấp VGA nhanh chóng.',
    budgetHint: 'Từ ~1 triệu (mẫu)',
    route: '/linh-kien-pc?need=pc-upgrade',
  },
]

export const BASE_PRODUCTS: Product[] = [
  // CPU
  {
    id: 'cpu-i5-14400f',
    slug: 'intel-core-i5-14400f',
    name: 'Intel Core i5-14400F',
    brand: 'Intel',
    category: 'cpu',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'office-study', 'pc-upgrade'],
    shortSpec: '10 nhân 16 luồng • Socket LGA1700 • Turbo 4.7GHz',
    specs: {
      Socket: 'LGA1700',
      'Số nhân / luồng': '10 nhân / 16 luồng',
      'Xung nhịp tối đa': '4.7 GHz',
      'Hỗ trợ RAM': 'DDR4 / DDR5',
      TDP: '65W (Max Turbo 148W)',
    },
    price: 4890000,
    originalPrice: 5490000,
    rating: 4.9,
    reviewCount: 64,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Nâng cấp PC tối ưu chi phí (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    variants: [
      { id: 'tray', label: 'Bản Tray (Không hộp)', priceDelta: -250000 },
      { id: 'box', label: 'Bản Box chính hãng (Mẫu)', priceDelta: 0 },
    ],
    image: '/images/products/cpu/core-i5-14400f.jpg',
    description:
      'Bộ vi xử lý tầm trung cân bằng giữa hiệu năng chơi game và làm việc đa nhiệm. Dữ liệu giá và thông số được dùng để minh họa trải nghiệm chọn mua tại JATech.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'cpu-r5-7600',
    slug: 'amd-ryzen-5-7600',
    name: 'AMD Ryzen 5 7600',
    brand: 'AMD',
    category: 'cpu',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'creator', 'pc-upgrade'],
    shortSpec: '6 nhân 12 luồng • Socket AM5 • Hỗ trợ DDR5',
    specs: {
      Socket: 'AM5',
      'Số nhân / luồng': '6 nhân / 12 luồng',
      'Xung nhịp tối đa': '5.1 GHz',
      'Hỗ trợ RAM': 'DDR5',
      TDP: '65W',
    },
    price: 5190000,
    rating: 4.8,
    reviewCount: 39,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    variants: [{ id: 'box', label: 'Bản Box kèm tản (Mẫu)', priceDelta: 0 }],
    image: '/images/products/cpu/ryzen-5-7500f.jpg',
    description:
      'Vi xử lý kiến trúc Zen 4 trên nền tảng AM5 hiện đại, phù hợp cho cấu hình gaming và nâng cấp dài hạn. Nội dung mô tả mang tính minh họa.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'cpu-i7-14700k',
    slug: 'intel-core-i7-14700k',
    name: 'Intel Core i7-14700K',
    brand: 'Intel',
    category: 'cpu',
    categoryGroup: 'pc-parts',
    needs: ['creator', 'gaming'],
    shortSpec: '20 nhân 28 luồng • Socket LGA1700 • Turbo 5.6GHz',
    specs: {
      Socket: 'LGA1700',
      'Số nhân / luồng': '20 nhân / 28 luồng',
      'Xung nhịp tối đa': '5.6 GHz',
      'Hỗ trợ RAM': 'DDR4 / DDR5',
      TDP: '125W',
    },
    price: 9890000,
    originalPrice: 10690000,
    rating: 4.9,
    reviewCount: 28,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['deal'],
    dealCampaign: 'Nâng cấp PC tối ưu chi phí (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    image: '/images/products/cpu/core-i7-14700k.png',
    description:
      'Lựa chọn mạnh mẽ cho dựng video, lập trình, chạy máy ảo và gaming độ phân giải cao. Dữ liệu chỉ dùng cho bản demo.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // GPU
  {
    id: 'gpu-rtx-4060',
    slug: 'geforce-rtx-4060-8gb-dual',
    name: 'Card đồ họa RTX 4060 8GB Dual OC',
    brand: 'ASUS',
    category: 'gpu',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'creator', 'pc-upgrade'],
    shortSpec: '8GB GDDR6 • DLSS 3 • Khuyến nghị nguồn 550W',
    specs: {
      VRAM: '8GB GDDR6',
      'Cổng xuất hình': '3x DisplayPort, 1x HDMI 2.1',
      'Nguồn khuyến nghị': '550W',
      'Chiều dài': '227 mm',
    },
    price: 7890000,
    originalPrice: 8490000,
    rating: 4.8,
    reviewCount: 83,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Nâng cấp PC tối ưu chi phí (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    image: '/images/products/gpu/pny-rtx-5060-8gb.webp',
    description:
      'Card đồ họa tối ưu cho gaming 1080p mượt mà và chỉnh sửa ảnh/video cơ bản với mức tiêu thụ điện thấp.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'gpu-rtx-4070-super',
    slug: 'geforce-rtx-4070-super-12gb',
    name: 'Card đồ họa RTX 4070 Super 12GB',
    brand: 'Gigabyte',
    category: 'gpu',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'creator'],
    shortSpec: '12GB GDDR6X • 3 quạt tản nhiệt • Nguồn 650W+',
    specs: {
      VRAM: '12GB GDDR6X',
      'Cổng xuất hình': '3x DisplayPort 1.4a, 1x HDMI 2.1a',
      'Nguồn khuyến nghị': '650W',
      'Chiều dài': '300 mm',
    },
    price: 16490000,
    rating: 4.9,
    reviewCount: 31,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    image: '/images/products/gpu/pny-rtx-5070-12gb.jpg',
    description:
      'Hiệu năng 2K/1440p vượt trội và tăng tốc dựng phim 3D, AI cục bộ. Thông số và giá là dữ liệu mẫu.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Mainboard
  {
    id: 'mb-b760m-ddr5',
    slug: 'mainboard-b760m-wifi-ddr5',
    name: 'Bo mạch chủ B760M Pro WiFi DDR5',
    brand: 'MSI',
    category: 'mainboard',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'office-study', 'creator'],
    shortSpec: 'Socket LGA1700 • 4 khe DDR5 • 2x M.2 NVMe • WiFi 6E',
    specs: {
      Socket: 'LGA1700',
      'Kích thước': 'mATX',
      'Chuẩn RAM': 'DDR5 (tối đa 192GB)',
      'Kết nối': 'WiFi 6E, LAN 2.5Gbps, USB-C',
    },
    price: 3690000,
    rating: 4.7,
    reviewCount: 44,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller'],
    image: '/images/products/mainboard/rog-strix-b660g.jpg',
    description:
      'Bo mạch chủ tầm trung tích hợp sẵn WiFi 6E và tản nhiệt VRM ổn định cho các CPU Intel thế hệ 12–14.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'mb-b650m-am5',
    slug: 'mainboard-b650m-gaming-am5',
    name: 'Bo mạch chủ B650M Gaming Plus AM5',
    brand: 'ASUS',
    category: 'mainboard',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'creator'],
    shortSpec: 'Socket AM5 • DDR5 • PCIe 4.0 • 2.5G LAN',
    specs: {
      Socket: 'AM5',
      'Kích thước': 'mATX',
      'Chuẩn RAM': 'DDR5',
      'Kết nối': 'LAN 2.5Gbps, 2x M.2',
    },
    price: 4190000,
    rating: 4.8,
    reviewCount: 22,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    image: '/images/products/mainboard/msi-b650-gaming-plus.jpg',
    description:
      'Nền tảng AM5 bền bỉ cho dòng CPU Ryzen 7000/8000/9000. Giá bán là dữ liệu demo.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // RAM
  {
    id: 'ram-32gb-ddr5',
    slug: 'ram-32gb-ddr5-6000',
    name: 'RAM 32GB (2x16GB) DDR5 6000MHz',
    brand: 'Corsair',
    category: 'ram',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'creator', 'pc-upgrade'],
    shortSpec: '32GB Dual Channel • DDR5 • 6000MHz CL36',
    specs: {
      'Dung lượng': '32GB (2x16GB)',
      'Chuẩn RAM': 'DDR5',
      'Tốc độ': '6000 MT/s',
      'Tản nhiệt': 'Nhôm đen tản nhiệt thấp',
    },
    price: 2690000,
    originalPrice: 2990000,
    rating: 4.9,
    reviewCount: 51,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Nâng cấp PC tối ưu chi phí (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    variants: [
      { id: '16gb', label: '16GB (2x8GB) DDR5', priceDelta: -1100000 },
      { id: '32gb', label: '32GB (2x16GB) DDR5', priceDelta: 0 },
    ],
    image: '/images/products/ram/kingston-fury-beast-ddr5.webp',
    description:
      'Bộ nhớ DDR5 tốc độ cao giúp mở nhiều tab trình duyệt, IDE lập trình và phần mềm dựng hình mượt mà.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Storage
  {
    id: 'ssd-1tb-gen4',
    slug: 'ssd-nvme-1tb-gen4',
    name: 'SSD NVMe M.2 1TB PCIe Gen4',
    brand: 'Samsung',
    category: 'storage',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'office-study', 'creator', 'pc-upgrade'],
    shortSpec: '1TB M.2 2280 • Đọc 5000 MB/s • PCIe 4.0',
    specs: {
      'Dung lượng': '1TB',
      'Chuẩn giao tiếp': 'M.2 NVMe PCIe 4.0 x4',
      'Tốc độ đọc': 'Lên đến 5.000 MB/s (mẫu)',
      'Kích thước': '2280',
    },
    price: 1890000,
    originalPrice: 2250000,
    rating: 4.9,
    reviewCount: 112,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Nâng cấp PC tối ưu chi phí (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    variants: [
      { id: '500gb', label: '500GB', priceDelta: -650000 },
      { id: '1tb', label: '1TB', priceDelta: 0 },
      { id: '2tb', label: '2TB', priceDelta: 1650000 },
    ],
    image: '/images/products/storage/lexar-nq780-1tb.webp',
    description:
      'Ổ cứng SSD NVMe tăng tốc khởi động hệ điều hành, mở ứng dụng và chép dữ liệu lớn. Phù hợp nâng cấp cả PC lẫn laptop.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // PSU, Case, Cooling
  {
    id: 'psu-650w-bronze',
    slug: 'nguon-650w-80-plus-bronze',
    name: 'Nguồn máy tính 650W 80+ Bronze',
    brand: 'Cooler Master',
    category: 'psu-case-cooling',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'office-study', 'pc-upgrade'],
    shortSpec: '650W thực • Hiệu suất 80+ Bronze • Quạt 120mm êm',
    specs: {
      'Công suất': '650W',
      'Chuẩn hiệu suất': '80 Plus Bronze',
      'Đầu cấp GPU': '2x PCIe 8-pin (6+2)',
      'Kích thước': 'ATX tiêu chuẩn',
    },
    price: 1390000,
    rating: 4.7,
    reviewCount: 47,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller'],
    image: '/images/products/psu-case-cooling/psu-corsair-rm650.webp',
    description:
      'Bộ nguồn ổn định cho cấu hình tầm trung dùng RTX 4060 hoặc RTX 4070 Super.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'case-airflow-matx',
    slug: 'vo-case-airflow-matx-kinh',
    name: 'Vỏ máy tính Airflow mATX Kính cường lực',
    brand: 'NZXT',
    category: 'psu-case-cooling',
    categoryGroup: 'pc-parts',
    needs: ['gaming', 'office-study', 'creator'],
    shortSpec: 'Hỗ trợ mATX/ITX • Mặt lưới thoáng khí • Kèm 3 quạt',
    specs: {
      'Hỗ trợ Mainboard': 'mATX, Mini-ITX',
      'GPU tối đa': '340 mm',
      'Quạt đi kèm': '3x 120mm',
      'Cổng trước': 'USB-C, USB 3.0, Audio',
    },
    price: 1590000,
    rating: 4.8,
    reviewCount: 35,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    image: '/images/products/psu-case-cooling/case-montech-panoramic.jpg',
    description:
      'Thiết kế tối giản với mặt trước dạng lưới giúp tối ưu luồng gió và dễ đi dây gọn gàng.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Laptop
  {
    id: 'laptop-zenbook-14',
    slug: 'laptop-ultrabook-14-oled-sv',
    name: 'Laptop JATech ProBook 14 OLED',
    brand: 'ASUS',
    category: 'laptop',
    categoryGroup: 'laptop-accessories',
    needs: ['student-laptop', 'office-study', 'remote-work'],
    shortSpec: 'Core Ultra 5 • 16GB RAM • 512GB SSD • 14" 2.8K OLED • 1.2kg',
    specs: {
      CPU: 'Intel Core Ultra 5 (mẫu)',
      RAM: '16GB LPDDR5X',
      'Ổ cứng': '512GB NVMe SSD',
      'Màn hình': '14 inch OLED 120Hz',
      'Trọng lượng': '1.2 kg',
    },
    price: 21490000,
    originalPrice: 23990000,
    rating: 4.9,
    reviewCount: 58,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Back to Campus — Sinh viên & Văn phòng (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    variants: [
      { id: '16-512', label: '16GB / 512GB SSD', priceDelta: 0 },
      { id: '32-1tb', label: '32GB / 1TB SSD', priceDelta: 3200000 },
    ],
    image: '/images/products/laptop/hp-elitebook-840-g11.png',
    description:
      'Mẫu laptop mỏng nhẹ dành cho sinh viên các ngành và nhân viên văn phòng thường xuyên di chuyển. Giá và cấu hình mang tính minh họa.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'laptop-dev-16',
    slug: 'laptop-workstation-16-it',
    name: 'Laptop TechStation 16 IT & Creator',
    brand: 'Lenovo',
    category: 'laptop',
    categoryGroup: 'laptop-accessories',
    needs: ['creator', 'student-laptop', 'remote-work'],
    shortSpec: 'Ryzen 7 • 32GB RAM • RTX 4060 8GB • 16" IPS 165Hz',
    specs: {
      CPU: 'AMD Ryzen 7 8845HS (mẫu)',
      RAM: '32GB DDR5',
      GPU: 'RTX 4060 8GB',
      'Ổ cứng': '1TB NVMe SSD',
      'Màn hình': '16 inch 2.5K 165Hz 100% sRGB',
    },
    price: 28990000,
    rating: 4.8,
    reviewCount: 27,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    image: '/images/products/laptop/thinkpad-e16-g1.webp',
    description:
      'Laptop hiệu năng cao cho sinh viên IT, kỹ sư phần mềm, thiết kế đồ họa và làm việc từ xa chuyên sâu.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Monitor
  {
    id: 'monitor-27-2k-ips',
    slug: 'man-hinh-27-2k-ips-100hz',
    name: 'Màn hình 27" QHD IPS 100Hz USB-C',
    brand: 'Dell',
    category: 'monitor',
    categoryGroup: 'laptop-accessories',
    needs: ['remote-work', 'office-study', 'creator'],
    shortSpec: '27 inch 2560x1440 • IPS 99% sRGB • USB-C 65W PD',
    specs: {
      'Kích thước': '27 inch',
      'Độ phân giải': '2560 x 1440 (QHD)',
      'Tấm nền': 'IPS chống chói',
      'Kết nối': 'USB-C (sạc 65W), HDMI, DisplayPort',
    },
    price: 6290000,
    originalPrice: 6990000,
    rating: 4.9,
    reviewCount: 74,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller', 'deal'],
    dealCampaign: 'Góc làm việc từ xa (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    image: '/images/products/monitor/msi-mag-27-wqhd.jpg',
    description:
      'Chỉ một sợi cáp USB-C vừa xuất hình vừa sạc laptop, tối ưu không gian làm việc gọn gàng tại nhà hoặc văn phòng.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Peripherals
  {
    id: 'kb-mech-75',
    slug: 'ban-phim-co-khong-day-75',
    name: 'Bàn phím cơ không dây 75% Silent Switch',
    brand: 'Keychron',
    category: 'peripherals',
    categoryGroup: 'laptop-accessories',
    needs: ['remote-work', 'office-study', 'gaming'],
    shortSpec: 'Layout 75% • 3 chế độ kết nối • Pin 4000mAh • Mac/Win',
    specs: {
      Layout: '75% (84 phím)',
      'Kết nối': 'Bluetooth 5.1 / 2.4GHz / USB-C',
      Switch: 'Silent Tactile (gõ êm)',
      'Tương thích': 'Windows & macOS',
    },
    price: 1790000,
    rating: 4.8,
    reviewCount: 91,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['bestseller'],
    image: '/images/products/peripherals/kb-topo-75-knob.webp',
    description:
      'Bàn phím cơ gõ êm phù hợp môi trường văn phòng, thư viện và làm việc ban đêm.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
  {
    id: 'mouse-ergo-wireless',
    slug: 'chuot-cong-thai-hoc-khong-day',
    name: 'Chuột công thái học không dây đa thiết bị',
    brand: 'Logitech',
    category: 'peripherals',
    categoryGroup: 'laptop-accessories',
    needs: ['remote-work', 'office-study'],
    shortSpec: 'Kết nối 3 thiết bị • Cuộn siêu tốc • Sạc USB-C',
    specs: {
      'Cảm biến': '8000 DPI (hoạt động trên kính)',
      'Kết nối': 'Bluetooth / Logi Bolt',
      Pin: 'Sạc USB-C (dùng nhiều tuần)',
    },
    price: 1990000,
    originalPrice: 2290000,
    rating: 4.9,
    reviewCount: 63,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['deal'],
    dealCampaign: 'Góc làm việc từ xa (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    image: '/images/products/peripherals/mouse-logitech-g502x.webp',
    description:
      'Thiết kế ôm tay giúp giảm mỏi cổ tay khi làm việc dài giờ với bảng tính, thiết kế hoặc lập trình.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Smartwatch
  {
    id: 'watch-titan-pro',
    slug: 'dong-ho-thong-minh-titan-amoled',
    name: 'Đồng hồ thông minh PulseWatch Titan',
    brand: 'Garmin',
    category: 'smartwatch',
    categoryGroup: 'smart-devices',
    needs: ['remote-work', 'office-study', 'student-laptop'],
    shortSpec: 'Màn hình AMOLED 1.43" • GPS băng tần kép • Pin 10 ngày',
    specs: {
      'Màn hình': '1.43" AMOLED kính Sapphire (mẫu)',
      'Kháng nước': '5ATM',
      'Thời lượng pin': 'Lên đến 10 ngày (mẫu)',
      'Theo dõi': 'Nhịp tim, giấc ngủ, SpO2, 100+ môn thể thao',
    },
    price: 4990000,
    originalPrice: 5590000,
    rating: 4.8,
    reviewCount: 45,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new', 'deal'],
    dealCampaign: 'Thiết bị thông minh đeo tay & mắt (Minh họa)',
    dealExpiry: 'Hạn minh họa: 31/12/2026',
    variants: [
      { id: '42mm', label: 'Bản 42mm Dây Silicone', priceDelta: 0 },
      { id: '46mm', label: 'Bản 46mm Dây Titan', priceDelta: 700000 },
    ],
    image: '/images/products/smartwatch/watch-s10-olive.webp',
    description:
      'Đồng bộ thông báo công việc, nhắc nhở vận động cho dân văn phòng và theo dõi chỉ số luyện tập hằng ngày.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },

  // Smart Glasses
  {
    id: 'glasses-vision-lite',
    slug: 'kinh-mat-thong-minh-vision-audio',
    name: 'Kính mắt thông minh VisionLite Audio',
    brand: 'JATech Gear',
    category: 'smartglasses',
    categoryGroup: 'smart-devices',
    needs: ['remote-work', 'student-laptop'],
    shortSpec: 'Loa mở chống rò âm • Lọc ánh sáng xanh • Pin 8 giờ',
    specs: {
      'Âm thanh': 'Loa định hướng mở + 2 micro lọc ồn',
      'Tròng kính': 'Chống ánh sáng xanh (có thể lắp tròng cận)',
      'Trọng lượng': '38 gram',
      'Kết nối': 'Bluetooth 5.3',
    },
    price: 3890000,
    rating: 4.6,
    reviewCount: 19,
    stockStatus: 'Còn hàng (mẫu)',
    tags: ['new'],
    variants: [
      { id: 'clear', label: 'Tròng trong lọc ánh sáng xanh', priceDelta: 0 },
      { id: 'sun', label: 'Tròng râm chống tia UV', priceDelta: 200000 },
    ],
    image: '/images/products/smartglasses/rayban-meta-wayfarer-clear.webp',
    description:
      'Kính mắt thông minh tích hợp loa mở giúp họp trực tuyến hoặc nghe podcast rảnh tay mà vẫn nghe được môi trường xung quanh.',
    warrantyPlaceholder: 'Bảo hành mẫu: Hiển thị theo chính sách chính thức khi vận hành (Placeholder).',
  },
]

export const PRODUCTS: Product[] = [...BASE_PRODUCTS, ...EXPANDED_PRODUCTS, ...BRAND_PRODUCTS, ...LAPTOP_CATALOG_PRODUCTS]

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id || p.slug === id)
}

export function getCategoryName(category: CategoryId): string {
  return CATEGORIES.find((c) => c.id === category)?.shortName ?? category
}
