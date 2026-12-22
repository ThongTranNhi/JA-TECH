import type React from 'react'
import {
  Laptop,
  Gamepad2,
  Monitor,
  Cpu,
  HardDrive,
  Zap,
  Keyboard,
  Mouse,
  Headphones,
  Watch,
  Glasses,
  Mic,
  Cable,
  Tag,
  Info,
} from 'lucide-react'

export interface CategorySubGroup {
  heading: string
  headingTo: string
  items: { label: string; to: string }[]
}

export interface CategoryMenuItem {
  id: string
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  groups: CategorySubGroup[]
}

export const CATEGORY_MENU: CategoryMenuItem[] = [
  {
    id: 'laptop',
    label: 'Laptop',
    to: '/laptop-phu-kien?category=laptop',
    icon: Laptop,
    groups: [
      {
        heading: 'Laptop theo nhu cầu',
        headingTo: '/laptop-phu-kien?category=laptop',
        items: [
          { label: 'Laptop cho sinh viên', to: '/laptop-phu-kien?category=laptop&need=student-laptop' },
          { label: 'Laptop học tập & văn phòng', to: '/laptop-phu-kien?category=laptop&need=office-study' },
          { label: 'Laptop làm việc từ xa', to: '/laptop-phu-kien?category=laptop&need=remote-work' },
          { label: 'Laptop IT & Sáng tạo', to: '/laptop-phu-kien?category=laptop&need=creator' },
        ],
      },
      {
        heading: 'Laptop theo hãng',
        headingTo: '/laptop-phu-kien?category=laptop',
        items: [
          { label: 'Laptop ASUS', to: '/laptop-phu-kien?category=laptop&q=ASUS' },
          { label: 'Laptop Lenovo', to: '/laptop-phu-kien?category=laptop&q=Lenovo' },
          { label: 'Laptop Dell', to: '/laptop-phu-kien?category=laptop&q=Dell' },
          { label: 'Laptop HP / Acer', to: '/laptop-phu-kien?category=laptop&q=Acer' },
        ],
      },
      {
        heading: 'Cấu hình phổ biến',
        headingTo: '/laptop-phu-kien?category=laptop',
        items: [
          { label: 'Màn hình OLED', to: '/laptop-phu-kien?category=laptop&q=OLED' },
          { label: 'RAM 16GB', to: '/laptop-phu-kien?category=laptop&q=16GB' },
          { label: 'RAM 32GB', to: '/laptop-phu-kien?category=laptop&q=32GB' },
          { label: 'Mỏng nhẹ dưới 1.3kg', to: '/laptop-phu-kien?category=laptop&q=1.2' },
        ],
      },
    ],
  },
  {
    id: 'laptop-gaming',
    label: 'Laptop Gaming',
    to: '/laptop-phu-kien?category=laptop&need=gaming',
    icon: Gamepad2,
    groups: [
      {
        heading: 'Theo card đồ họa',
        headingTo: '/laptop-phu-kien?category=laptop&need=gaming',
        items: [
          { label: 'Laptop RTX 4050', to: '/laptop-phu-kien?category=laptop&q=RTX+4050' },
          { label: 'Laptop RTX 4060', to: '/laptop-phu-kien?category=laptop&q=RTX+4060' },
          { label: 'Laptop RTX 4070', to: '/laptop-phu-kien?category=laptop&q=RTX+4070' },
        ],
      },
      {
        heading: 'Dòng máy nổi bật',
        headingTo: '/laptop-phu-kien?category=laptop&need=gaming',
        items: [
          { label: 'Acer Nitro / Predator', to: '/laptop-phu-kien?category=laptop&q=Nitro' },
          { label: 'Lenovo LOQ / Legion', to: '/laptop-phu-kien?category=laptop&q=Legion' },
          { label: 'ASUS TUF / Zephyrus', to: '/laptop-phu-kien?category=laptop&q=TUF' },
          { label: 'MSI Katana', to: '/laptop-phu-kien?category=laptop&q=Katana' },
        ],
      },
    ],
  },
  {
    id: 'build-pc',
    label: 'PC JATech (Build PC)',
    to: '/build-pc',
    icon: Monitor,
    groups: [
      {
        heading: 'PC theo nhu cầu',
        headingTo: '/build-pc',
        items: [
          { label: 'PC Học tập & Văn phòng', to: '/linh-kien-pc?need=office-study' },
          { label: 'PC Gaming Full HD / 2K', to: '/linh-kien-pc?need=gaming' },
          { label: 'PC Sáng tạo & Đồ họa', to: '/linh-kien-pc?need=creator' },
          { label: 'Nâng cấp PC hiện có', to: '/linh-kien-pc?need=pc-upgrade' },
        ],
      },
      {
        heading: 'PC theo CPU Intel',
        headingTo: '/linh-kien-pc?category=cpu&q=Intel',
        items: [
          { label: 'PC Core i3', to: '/linh-kien-pc?category=cpu&q=i3' },
          { label: 'PC Core i5', to: '/linh-kien-pc?category=cpu&q=i5' },
          { label: 'PC Core i7', to: '/linh-kien-pc?category=cpu&q=i7' },
          { label: 'PC Core Ultra', to: '/linh-kien-pc?category=cpu&q=Ultra' },
        ],
      },
      {
        heading: 'PC theo CPU AMD',
        headingTo: '/linh-kien-pc?category=cpu&q=AMD',
        items: [
          { label: 'PC AMD Ryzen 5', to: '/linh-kien-pc?category=cpu&q=Ryzen+5' },
          { label: 'PC AMD Ryzen 7', to: '/linh-kien-pc?category=cpu&q=Ryzen+7' },
          { label: 'PC AMD Ryzen 9', to: '/linh-kien-pc?category=cpu&q=Ryzen+9' },
        ],
      },
      {
        heading: 'Công cụ Build PC',
        headingTo: '/build-pc',
        items: [
          { label: 'Tự chọn cấu hình theo ngân sách', to: '/build-pc' },
          { label: 'Kiểm tra tương thích linh kiện', to: '/build-pc' },
        ],
      },
    ],
  },
  {
    id: 'main-cpu-vga',
    label: 'Main, CPU, VGA',
    to: '/linh-kien-pc?category=cpu',
    icon: Cpu,
    groups: [
      {
        heading: 'VGA RTX Series',
        headingTo: '/linh-kien-pc?category=gpu',
        items: [
          { label: 'RTX 5070 / 5070 Ti', to: '/linh-kien-pc?category=gpu&q=RTX+5070' },
          { label: 'RTX 4080 Super / 4090', to: '/linh-kien-pc?category=gpu&q=RTX+4080' },
          { label: 'RTX 4070 / 4070 Super', to: '/linh-kien-pc?category=gpu&q=RTX+4070' },
          { label: 'RTX 4060 / 4060 Ti', to: '/linh-kien-pc?category=gpu&q=RTX+4060' },
          { label: 'RTX 3050 / 3060', to: '/linh-kien-pc?category=gpu&q=RTX+30' },
        ],
      },
      {
        heading: 'VGA AMD & Intel',
        headingTo: '/linh-kien-pc?category=gpu',
        items: [
          { label: 'AMD Radeon RX 7600 / 7700 XT', to: '/linh-kien-pc?category=gpu&q=RX+7' },
          { label: 'AMD Radeon RX 7800 XT / 7900 XT', to: '/linh-kien-pc?category=gpu&q=RX+7800' },
          { label: 'Intel Arc B580', to: '/linh-kien-pc?category=gpu&q=Arc' },
        ],
      },
      {
        heading: 'Bo mạch chủ Intel',
        headingTo: '/linh-kien-pc?category=mainboard&q=LGA',
        items: [
          { label: 'Z890 / B860 (LGA1851)', to: '/linh-kien-pc?category=mainboard&q=890' },
          { label: 'Z790 (LGA1700)', to: '/linh-kien-pc?category=mainboard&q=Z790' },
          { label: 'B760 (LGA1700)', to: '/linh-kien-pc?category=mainboard&q=B760' },
          { label: 'H610 (LGA1700)', to: '/linh-kien-pc?category=mainboard&q=H610' },
        ],
      },
      {
        heading: 'Bo mạch chủ AMD',
        headingTo: '/linh-kien-pc?category=mainboard&q=AM',
        items: [
          { label: 'AMD X870 / X670E (AM5)', to: '/linh-kien-pc?category=mainboard&q=X870' },
          { label: 'AMD B650 / B850 (AM5)', to: '/linh-kien-pc?category=mainboard&q=B650' },
          { label: 'AMD B550 / A520 (AM4)', to: '/linh-kien-pc?category=mainboard&q=B550' },
        ],
      },
      {
        heading: 'CPU Intel & AMD',
        headingTo: '/linh-kien-pc?category=cpu',
        items: [
          { label: 'Intel Core Ultra Series 2', to: '/linh-kien-pc?category=cpu&q=Ultra' },
          { label: 'Intel Core i5 / i7 / i9', to: '/linh-kien-pc?category=cpu&q=Intel' },
          { label: 'AMD Ryzen 5 / 7 / 9', to: '/linh-kien-pc?category=cpu&q=Ryzen' },
        ],
      },
    ],
  },
  {
    id: 'case-psu-cooling',
    label: 'Case, Nguồn, Tản',
    to: '/linh-kien-pc?category=psu-case-cooling',
    icon: Zap,
    groups: [
      {
        heading: 'Case theo hãng',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Case',
        items: [
          { label: 'Case ASUS', to: '/linh-kien-pc?category=psu-case-cooling&q=ASUS' },
          { label: 'Case Corsair', to: '/linh-kien-pc?category=psu-case-cooling&q=Corsair' },
          { label: 'Case Lian Li', to: '/linh-kien-pc?category=psu-case-cooling&q=Lian+Li' },
          { label: 'Case NZXT / DeepCool', to: '/linh-kien-pc?category=psu-case-cooling&q=NZXT' },
        ],
      },
      {
        heading: 'Nguồn theo công suất',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn',
        items: [
          { label: 'Nguồn 500W – 550W', to: '/linh-kien-pc?category=psu-case-cooling&q=500W' },
          { label: 'Nguồn 650W', to: '/linh-kien-pc?category=psu-case-cooling&q=650W' },
          { label: 'Nguồn 750W – 850W', to: '/linh-kien-pc?category=psu-case-cooling&q=750W' },
          { label: 'Nguồn 1000W', to: '/linh-kien-pc?category=psu-case-cooling&q=1000W' },
        ],
      },
      {
        heading: 'Loại tản nhiệt',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Tản',
        items: [
          { label: 'Tản nhiệt AIO 240mm', to: '/linh-kien-pc?category=psu-case-cooling&q=240mm' },
          { label: 'Tản nhiệt AIO 360mm', to: '/linh-kien-pc?category=psu-case-cooling&q=360mm' },
          { label: 'Tản nhiệt khí', to: '/linh-kien-pc?category=psu-case-cooling&q=Tản+nhiệt+khí' },
          { label: 'Quạt Case', to: '/linh-kien-pc?category=psu-case-cooling&q=quạt' },
        ],
      },
    ],
  },
  {
    id: 'storage-ram',
    label: 'Ổ cứng, RAM, Thẻ nhớ',
    to: '/linh-kien-pc?category=ram',
    icon: HardDrive,
    groups: [
      {
        heading: 'Dung lượng RAM',
        headingTo: '/linh-kien-pc?category=ram',
        items: [
          { label: 'RAM 8GB', to: '/linh-kien-pc?category=ram&q=8GB' },
          { label: 'RAM 16GB', to: '/linh-kien-pc?category=ram&q=16GB' },
          { label: 'RAM 32GB', to: '/linh-kien-pc?category=ram&q=32GB' },
          { label: 'RAM 64GB', to: '/linh-kien-pc?category=ram&q=64GB' },
        ],
      },
      {
        heading: 'Loại & Hãng RAM',
        headingTo: '/linh-kien-pc?category=ram',
        items: [
          { label: 'RAM DDR4', to: '/linh-kien-pc?category=ram&q=DDR4' },
          { label: 'RAM DDR5', to: '/linh-kien-pc?category=ram&q=DDR5' },
          { label: 'RAM Laptop SO-DIMM', to: '/linh-kien-pc?category=ram&q=Laptop' },
          { label: 'Corsair / Kingston / G.Skill', to: '/linh-kien-pc?category=ram&q=Corsair' },
        ],
      },
      {
        heading: 'Dung lượng SSD',
        headingTo: '/linh-kien-pc?category=storage',
        items: [
          { label: 'SSD 256GB – 500GB', to: '/linh-kien-pc?category=storage&q=500GB' },
          { label: 'SSD 1TB', to: '/linh-kien-pc?category=storage&q=1TB' },
          { label: 'SSD 2TB – 4TB', to: '/linh-kien-pc?category=storage&q=2TB' },
          { label: 'SSD Di động USB-C', to: '/linh-kien-pc?category=storage&q=Di+động' },
        ],
      },
      {
        heading: 'Hãng SSD & HDD',
        headingTo: '/linh-kien-pc?category=storage',
        items: [
          { label: 'Samsung / WD / Kingston', to: '/linh-kien-pc?category=storage&q=Samsung' },
          { label: 'Ổ cứng HDD 1TB – 4TB', to: '/linh-kien-pc?category=storage&q=HDD' },
        ],
      },
    ],
  },
  {
    id: 'monitor',
    label: 'Màn hình',
    to: '/laptop-phu-kien?category=monitor',
    icon: Monitor,
    groups: [
      {
        heading: 'Theo kích thước',
        headingTo: '/laptop-phu-kien?category=monitor',
        items: [
          { label: 'Màn hình 24 inch', to: '/laptop-phu-kien?category=monitor&q=24' },
          { label: 'Màn hình 27 inch', to: '/laptop-phu-kien?category=monitor&q=27' },
          { label: 'Màn hình 32 – 34 inch Ultrawide', to: '/laptop-phu-kien?category=monitor&q=34' },
          { label: 'Màn hình di động 15.6"', to: '/laptop-phu-kien?category=monitor&q=Di+động' },
        ],
      },
      {
        heading: 'Theo độ phân giải & Tấm nền',
        headingTo: '/laptop-phu-kien?category=monitor',
        items: [
          { label: 'QHD (2560x1440)', to: '/laptop-phu-kien?category=monitor&q=QHD' },
          { label: '4K UHD / 5K Studio', to: '/laptop-phu-kien?category=monitor&q=4K' },
          { label: 'QD-OLED Gaming', to: '/laptop-phu-kien?category=monitor&q=OLED' },
          { label: 'Arm màn hình kẹp bàn', to: '/laptop-phu-kien?category=monitor&q=Arm' },
        ],
      },
    ],
  },
  {
    id: 'keyboard',
    label: 'Bàn phím',
    to: '/laptop-phu-kien?category=peripherals&q=Bàn+phím',
    icon: Keyboard,
    groups: [
      {
        heading: 'Theo kiểu bàn phím',
        headingTo: '/laptop-phu-kien?category=peripherals&q=Bàn+phím',
        items: [
          { label: 'Bàn phím cơ 65% – 75%', to: '/laptop-phu-kien?category=peripherals&q=75%' },
          { label: 'Bàn phím Full-size văn phòng', to: '/laptop-phu-kien?category=peripherals&q=Full-size' },
          { label: 'Bàn phím không dây đa thiết bị', to: '/laptop-phu-kien?category=peripherals&q=Bàn+phím' },
          { label: 'Bàn phím Gaming Rapid Trigger', to: '/laptop-phu-kien?category=peripherals&q=Rapid' },
        ],
      },
    ],
  },
  {
    id: 'mouse',
    label: 'Chuột + Lót chuột',
    to: '/laptop-phu-kien?category=peripherals&q=Chuột',
    icon: Mouse,
    groups: [
      {
        heading: 'Chuột & Bàn di chuột',
        headingTo: '/laptop-phu-kien?category=peripherals&q=Chuột',
        items: [
          { label: 'Chuột công thái học không dây', to: '/laptop-phu-kien?category=peripherals&q=công+thái+học' },
          { label: 'Chuột Gaming siêu nhẹ', to: '/laptop-phu-kien?category=peripherals&q=Chuột+Gaming' },
          { label: 'Chuột Silent văn phòng', to: '/laptop-phu-kien?category=peripherals&q=Silent' },
          { label: 'Lót chuột Deskmat 90x40cm', to: '/laptop-phu-kien?category=peripherals&q=Deskmat' },
        ],
      },
    ],
  },
  {
    id: 'headset',
    label: 'Tai nghe',
    to: '/laptop-phu-kien?category=peripherals&q=Tai+nghe',
    icon: Headphones,
    groups: [
      {
        heading: 'Tai nghe theo nhu cầu',
        headingTo: '/laptop-phu-kien?category=peripherals&q=Tai+nghe',
        items: [
          { label: 'Tai nghe chống ồn làm việc từ xa', to: '/laptop-phu-kien?category=peripherals&q=Chống+ồn' },
          { label: 'Tai nghe Gaming không dây', to: '/laptop-phu-kien?category=peripherals&q=Tai+nghe+Gaming' },
          { label: 'Tai nghe họp trực tuyến nhẹ', to: '/laptop-phu-kien?category=peripherals&q=Họp' },
        ],
      },
    ],
  },
  {
    id: 'smartwatch',
    label: 'Đồng hồ thông minh',
    to: '/laptop-phu-kien?category=smartwatch',
    icon: Watch,
    groups: [
      {
        heading: 'Theo nhu cầu & thương hiệu',
        headingTo: '/laptop-phu-kien?category=smartwatch',
        items: [
          { label: 'Đồng hồ thể thao GPS', to: '/laptop-phu-kien?category=smartwatch&q=GPS' },
          { label: 'Đồng hồ văn phòng mỏng nhẹ', to: '/laptop-phu-kien?category=smartwatch&q=AMOLED' },
          { label: 'Garmin / Huawei / Amazfit / Xiaomi', to: '/laptop-phu-kien?category=smartwatch' },
        ],
      },
    ],
  },
  {
    id: 'smartglasses',
    label: 'Kính mắt thông minh',
    to: '/laptop-phu-kien?category=smartglasses',
    icon: Glasses,
    groups: [
      {
        heading: 'Các dòng kính thông minh',
        headingTo: '/laptop-phu-kien?category=smartglasses',
        items: [
          { label: 'Kính loa mở chống ánh sáng xanh', to: '/laptop-phu-kien?category=smartglasses&q=ánh+sáng+xanh' },
          { label: 'Kính màn hình ảo USB-C', to: '/laptop-phu-kien?category=smartglasses&q=màn+hình+ảo' },
          { label: 'Kính Camera POV / Vlog', to: '/laptop-phu-kien?category=smartglasses&q=Camera' },
        ],
      },
    ],
  },
  {
    id: 'audio-cam',
    label: 'Loa, Micro, Webcam',
    to: '/laptop-phu-kien?category=peripherals&q=Webcam',
    icon: Mic,
    groups: [
      {
        heading: 'Thiết bị họp & sáng tạo',
        headingTo: '/laptop-phu-kien?category=peripherals',
        items: [
          { label: 'Webcam 4K HDR họp trực tuyến', to: '/laptop-phu-kien?category=peripherals&q=Webcam' },
          { label: 'Microphone USB thu âm Podcast', to: '/laptop-phu-kien?category=peripherals&q=Microphone' },
        ],
      },
    ],
  },
  {
    id: 'accessories',
    label: 'Phụ kiện, Hub & Sạc',
    to: '/laptop-phu-kien?category=peripherals',
    icon: Cable,
    groups: [
      {
        heading: 'Phụ kiện góc làm việc',
        headingTo: '/laptop-phu-kien?category=peripherals',
        items: [
          { label: 'Hub USB-C 7-in-1 HDMI 4K', to: '/laptop-phu-kien?category=peripherals&q=Hub' },
          { label: 'Củ sạc GaN 100W đa cổng', to: '/laptop-phu-kien?category=peripherals&q=GaN' },
          { label: 'Đế nâng laptop nhôm nguyên khối', to: '/laptop-phu-kien?category=peripherals&q=Đế' },
        ],
      },
    ],
  },
  {
    id: 'deals',
    label: 'Ưu đãi & Nâng cấp',
    to: '/uu-dai',
    icon: Tag,
    groups: [
      {
        heading: 'Chương trình minh họa',
        headingTo: '/uu-dai',
        items: [
          { label: 'Tất cả sản phẩm đang ưu đãi', to: '/uu-dai' },
          { label: 'Nâng cấp RAM & SSD tối ưu', to: '/linh-kien-pc?need=pc-upgrade' },
        ],
      },
    ],
  },
  {
    id: 'support',
    label: 'Dịch vụ và thông tin khác',
    to: '/ho-tro',
    icon: Info,
    groups: [
      {
        heading: 'Hỗ trợ tại JATech',
        headingTo: '/ho-tro',
        items: [
          { label: 'Tư vấn chọn laptop & cấu hình PC', to: '/ho-tro' },
          { label: 'Kiểm tra tương thích linh kiện', to: '/build-pc' },
          { label: 'Câu hỏi thường gặp & Liên hệ', to: '/ho-tro' },
        ],
      },
    ],
  },
]
