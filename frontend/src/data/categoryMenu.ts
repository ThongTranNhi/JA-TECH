import type React from 'react'
import {
  Laptop,
  Monitor,
  Cpu,
  CircuitBoard,
  HardDrive,
  MemoryStick,
  Zap,
  Box,
  Fan,
  Keyboard,
  Mouse,
  Headphones,
  Watch,
  Glasses,
  PcCase,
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
    id: 'pc-gaming',
    label: 'PC Gaming',
    to: '/linh-kien-pc?category=pc-gaming',
    icon: PcCase,
    groups: [
      {
        heading: 'PC theo nhu cầu',
        headingTo: '/linh-kien-pc?category=pc-gaming',
        items: [
          { label: 'PC Gaming Full HD / 2K', to: '/linh-kien-pc?category=pc-gaming&need=gaming' },
          { label: 'PC Sáng tạo nội dung', to: '/linh-kien-pc?category=pc-gaming&need=creator' },
          { label: 'PC Học tập & Văn phòng', to: '/linh-kien-pc?category=pc-gaming&need=office-study' },
          { label: 'Tự Build PC theo ngân sách', to: '/build-pc' },
        ],
      },
      {
        heading: 'Theo cấu hình VGA / CPU',
        headingTo: '/linh-kien-pc?category=pc-gaming',
        items: [
          { label: 'PC RTX 4060 / 4060 Ti', to: '/linh-kien-pc?category=pc-gaming&q=RTX+4060' },
          { label: 'PC RTX 4070 / 5070', to: '/linh-kien-pc?category=pc-gaming&q=5070' },
          { label: 'PC RTX 5080 / 5090', to: '/linh-kien-pc?category=pc-gaming&q=5080' },
          { label: 'PC Ryzen 7 / Core i7', to: '/linh-kien-pc?category=pc-gaming&q=Ryzen+7' },
        ],
      },
    ],
  },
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
          { label: 'Laptop văn phòng & học tập', to: '/laptop-phu-kien?category=laptop&need=office-study' },
          { label: 'Laptop làm việc từ xa', to: '/laptop-phu-kien?category=laptop&need=remote-work' },
          { label: 'Laptop Gaming & Đồ họa', to: '/laptop-phu-kien?category=laptop&need=gaming' },
        ],
      },
      {
        heading: 'Thương hiệu nổi bật',
        headingTo: '/laptop-phu-kien?category=laptop',
        items: [
          { label: 'Lenovo ThinkPad / Legion', to: '/laptop-phu-kien?category=laptop&q=Lenovo' },
          { label: 'ASUS ROG Strix', to: '/laptop-phu-kien?category=laptop&q=ASUS' },
          { label: 'MSI Raider / Katana', to: '/laptop-phu-kien?category=laptop&q=MSI' },
          { label: 'Dell Latitude / HP EliteBook', to: '/laptop-phu-kien?category=laptop&q=HP' },
        ],
      },
    ],
  },
  {
    id: 'cpu',
    label: 'CPU',
    to: '/linh-kien-pc?category=cpu',
    icon: Cpu,
    groups: [
      {
        heading: 'CPU Intel Core & Core Ultra',
        headingTo: '/linh-kien-pc?category=cpu&q=Intel',
        items: [
          { label: 'Intel Core i3 / i5', to: '/linh-kien-pc?category=cpu&q=i5' },
          { label: 'Intel Core i7 / i9', to: '/linh-kien-pc?category=cpu&q=i7' },
          { label: 'Intel Core Ultra Series 2', to: '/linh-kien-pc?category=cpu&q=Ultra' },
        ],
      },
      {
        heading: 'CPU AMD Ryzen',
        headingTo: '/linh-kien-pc?category=cpu&q=AMD',
        items: [
          { label: 'AMD Ryzen 5 (AM4 / AM5)', to: '/linh-kien-pc?category=cpu&q=Ryzen+5' },
          { label: 'AMD Ryzen 7 & 7800X3D', to: '/linh-kien-pc?category=cpu&q=Ryzen+7' },
          { label: 'AMD Ryzen 9 (Zen 5)', to: '/linh-kien-pc?category=cpu&q=Ryzen+9' },
        ],
      },
    ],
  },
  {
    id: 'mainboard',
    label: 'Mainboard',
    to: '/linh-kien-pc?category=mainboard',
    icon: CircuitBoard,
    groups: [
      {
        heading: 'Bo mạch chủ Intel',
        headingTo: '/linh-kien-pc?category=mainboard&q=LGA',
        items: [
          { label: 'Socket LGA1700 (B660 / B760)', to: '/linh-kien-pc?category=mainboard&q=LGA1700' },
          { label: 'ASUS ROG Strix Gaming', to: '/linh-kien-pc?category=mainboard&q=ASUS' },
        ],
      },
      {
        heading: 'Bo mạch chủ AMD',
        headingTo: '/linh-kien-pc?category=mainboard&q=AM5',
        items: [
          { label: 'AMD B650 / B650M (AM5)', to: '/linh-kien-pc?category=mainboard&q=B650' },
          { label: 'AMD X670E / X870E', to: '/linh-kien-pc?category=mainboard&q=Carbon' },
        ],
      },
    ],
  },
  {
    id: 'gpu',
    label: 'Card đồ họa',
    to: '/linh-kien-pc?category=gpu',
    icon: Monitor,
    groups: [
      {
        heading: 'NVIDIA GeForce RTX 50 Series',
        headingTo: '/linh-kien-pc?category=gpu&q=50',
        items: [
          { label: 'RTX 5060 / 5060 Ti', to: '/linh-kien-pc?category=gpu&q=5060' },
          { label: 'RTX 5070 / 5070 Ti', to: '/linh-kien-pc?category=gpu&q=5070' },
          { label: 'RTX 5080 / 5090', to: '/linh-kien-pc?category=gpu&q=5080' },
        ],
      },
      {
        heading: 'Phổ thông & Workstation',
        headingTo: '/linh-kien-pc?category=gpu',
        items: [
          { label: 'RTX 3050 / RTX 4060', to: '/linh-kien-pc?category=gpu&q=3050' },
          { label: 'NVIDIA RTX PRO Blackwell', to: '/linh-kien-pc?category=gpu&q=PRO' },
        ],
      },
    ],
  },
  {
    id: 'ram',
    label: 'RAM',
    to: '/linh-kien-pc?category=ram',
    icon: MemoryStick,
    groups: [
      {
        heading: 'Theo chuẩn bộ nhớ',
        headingTo: '/linh-kien-pc?category=ram',
        items: [
          { label: 'RAM DDR5 Bus 6000–6400MHz', to: '/linh-kien-pc?category=ram&q=DDR5' },
          { label: 'RAM DDR4 Bus 3200–3600MHz', to: '/linh-kien-pc?category=ram&q=DDR4' },
        ],
      },
      {
        heading: 'Thương hiệu',
        headingTo: '/linh-kien-pc?category=ram',
        items: [
          { label: 'Corsair / Kingston FURY', to: '/linh-kien-pc?category=ram&q=Corsair' },
          { label: 'G.SKILL / ADATA XPG', to: '/linh-kien-pc?category=ram&q=G.SKILL' },
        ],
      },
    ],
  },
  {
    id: 'storage',
    label: 'SSD và ổ cứng',
    to: '/linh-kien-pc?category=storage',
    icon: HardDrive,
    groups: [
      {
        heading: 'Theo chuẩn giao tiếp',
        headingTo: '/linh-kien-pc?category=storage',
        items: [
          { label: 'SSD NVMe PCIe Gen5', to: '/linh-kien-pc?category=storage&q=Gen5' },
          { label: 'SSD NVMe PCIe Gen4', to: '/linh-kien-pc?category=storage&q=Gen4' },
          { label: 'SSD NVMe PCIe Gen3', to: '/linh-kien-pc?category=storage&q=Gen3' },
        ],
      },
      {
        heading: 'Theo dung lượng',
        headingTo: '/linh-kien-pc?category=storage',
        items: [
          { label: '500GB – 512GB', to: '/linh-kien-pc?category=storage&q=500GB' },
          { label: '1TB – 2TB', to: '/linh-kien-pc?category=storage&q=1TB' },
        ],
      },
    ],
  },
  {
    id: 'psu',
    label: 'Nguồn máy tính',
    to: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn',
    icon: Zap,
    groups: [
      {
        heading: 'Theo công suất',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn',
        items: [
          { label: 'Nguồn 650W – 750W', to: '/linh-kien-pc?category=psu-case-cooling&q=650W' },
          { label: 'Nguồn 850W – 1200W', to: '/linh-kien-pc?category=psu-case-cooling&q=850W' },
        ],
      },
    ],
  },
  {
    id: 'case',
    label: 'Case PC',
    to: '/linh-kien-pc?category=psu-case-cooling&q=Vỏ+máy',
    icon: Box,
    groups: [
      {
        heading: 'Kiểu dáng vỏ máy',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Vỏ+máy',
        items: [
          { label: 'Case Kính cong / Panoramic', to: '/linh-kien-pc?category=psu-case-cooling&q=Panoramic' },
          { label: 'Case Trắng / ARGB', to: '/linh-kien-pc?category=psu-case-cooling&q=Trắng' },
        ],
      },
    ],
  },
  {
    id: 'cooling',
    label: 'Tản nhiệt',
    to: '/linh-kien-pc?category=psu-case-cooling&q=Tản+nhiệt',
    icon: Fan,
    groups: [
      {
        heading: 'Loại tản nhiệt',
        headingTo: '/linh-kien-pc?category=psu-case-cooling&q=Tản+nhiệt',
        items: [
          { label: 'Tản nhiệt nước AIO 360mm', to: '/linh-kien-pc?category=psu-case-cooling&q=360mm' },
          { label: 'Tản nhiệt khí tháp đơn / kép', to: '/linh-kien-pc?category=psu-case-cooling&q=Tản+khí' },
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
        heading: 'Theo độ phân giải & tần số',
        headingTo: '/laptop-phu-kien?category=monitor',
        items: [
          { label: 'Màn hình 24" Full HD 180Hz', to: '/laptop-phu-kien?category=monitor&q=180Hz' },
          { label: 'Màn hình 27" 2K QHD', to: '/laptop-phu-kien?category=monitor&q=2560x1440' },
          { label: 'Màn hình OLED / 4K', to: '/laptop-phu-kien?category=monitor&q=OLED' },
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
        heading: 'Bàn phím cơ',
        headingTo: '/laptop-phu-kien?category=peripherals&q=Bàn+phím',
        items: [
          { label: 'Layout 60% – 65% gọn nhẹ', to: '/laptop-phu-kien?category=peripherals&q=60%' },
          { label: 'Layout 75% – TKL không dây', to: '/laptop-phu-kien?category=peripherals&q=75%' },
          { label: 'ASUS ROG Azoth / Logitech / Corsair', to: '/laptop-phu-kien?category=peripherals&q=Azoth' },
        ],
      },
    ],
  },
  {
    id: 'mouse',
    label: 'Chuột',
    to: '/laptop-phu-kien?category=peripherals&q=Chuột',
    icon: Mouse,
    groups: [
      {
        heading: 'Chuột gaming & công thái học',
        headingTo: '/laptop-phu-kien?category=peripherals&q=Chuột',
        items: [
          { label: 'Chuột không dây siêu nhẹ', to: '/laptop-phu-kien?category=peripherals&q=WLMOUSE' },
          { label: 'Logitech G Pro / G502 X', to: '/laptop-phu-kien?category=peripherals&q=Logitech' },
          { label: 'Razer / Pulsar', to: '/laptop-phu-kien?category=peripherals&q=Razer' },
        ],
      },
    ],
  },
  {
    id: 'headset',
    label: 'Tai nghe',
    to: '/laptop-phu-kien?category=peripherals',
    icon: Headphones,
    groups: [
      {
        heading: 'Phụ kiện âm thanh & bàn làm việc',
        headingTo: '/laptop-phu-kien?category=peripherals',
        items: [
          { label: 'Xem tất cả phụ kiện ngoại vi', to: '/laptop-phu-kien?category=peripherals' },
          { label: 'Phụ kiện làm việc từ xa', to: '/laptop-phu-kien?need=remote-work' },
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
        heading: 'Theo thương hiệu',
        headingTo: '/laptop-phu-kien?category=smartwatch',
        items: [
          { label: 'Garmin Forerunner', to: '/laptop-phu-kien?category=smartwatch&q=Garmin' },
          { label: 'Samsung Galaxy Watch', to: '/laptop-phu-kien?category=smartwatch&q=Samsung' },
          { label: 'Huawei Watch Fit / GT', to: '/laptop-phu-kien?category=smartwatch&q=Huawei' },
        ],
      },
    ],
  },
  {
    id: 'smartglasses',
    label: 'Kính thông minh',
    to: '/laptop-phu-kien?category=smartglasses',
    icon: Glasses,
    groups: [
      {
        heading: 'Dòng kính thông minh',
        headingTo: '/laptop-phu-kien?category=smartglasses',
        items: [
          { label: 'Ray-Ban Meta (Camera & Loa mở)', to: '/laptop-phu-kien?category=smartglasses&q=Meta' },
          { label: 'Rokid AI & XREAL AR', to: '/laptop-phu-kien?category=smartglasses&q=Rokid' },
        ],
      },
    ],
  },
]
