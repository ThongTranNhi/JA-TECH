export type BuildSlotId =
  | 'cpu'
  | 'mainboard'
  | 'ram'
  | 'gpu'
  | 'storage'
  | 'psu'
  | 'case'
  | 'cooler'

export interface BuildPart {
  id: string
  slot: BuildSlotId
  name: string
  brand: string
  price: number
  shortSpec: string
  socket?: 'LGA1700' | 'AM5'
  memoryType?: 'DDR4' | 'DDR5'
  memorySupport?: ('DDR4' | 'DDR5')[]
  wattage?: number
  recommendedPsuWatt?: number
  formFactor?: 'ATX' | 'mATX'
  supportedFormFactors?: ('ATX' | 'mATX')[]
  supportedSockets?: ('LGA1700' | 'AM5')[]
  maxGpuLengthMm?: number
  lengthMm?: number
}

export const BUILD_SLOTS: { id: BuildSlotId; label: string; required: boolean }[] = [
  { id: 'cpu', label: '1. Bộ vi xử lý (CPU)', required: true },
  { id: 'mainboard', label: '2. Bo mạch chủ (Mainboard)', required: true },
  { id: 'ram', label: '3. Bộ nhớ trong (RAM)', required: true },
  { id: 'gpu', label: '4. Card đồ họa (VGA)', required: false },
  { id: 'storage', label: '5. Ổ cứng SSD', required: true },
  { id: 'psu', label: '6. Nguồn máy tính (PSU)', required: true },
  { id: 'case', label: '7. Vỏ máy tính (Case)', required: true },
  { id: 'cooler', label: '8. Tản nhiệt CPU', required: false },
]

export const BUILD_PARTS: BuildPart[] = [
  // CPU
  {
    id: 'b-cpu-i3-14100',
    slot: 'cpu',
    name: 'Intel Core i3-14100 (Có iGPU)',
    brand: 'Intel',
    price: 3190000,
    shortSpec: '4 nhân 8 luồng • LGA1700 • Phù hợp học tập/văn phòng',
    socket: 'LGA1700',
    memorySupport: ['DDR4', 'DDR5'],
  },
  {
    id: 'b-cpu-i5-14400f',
    slot: 'cpu',
    name: 'Intel Core i5-14400F',
    brand: 'Intel',
    price: 4890000,
    shortSpec: '10 nhân 16 luồng • LGA1700 • Cân bằng gaming & làm việc',
    socket: 'LGA1700',
    memorySupport: ['DDR4', 'DDR5'],
  },
  {
    id: 'b-cpu-r5-7600',
    slot: 'cpu',
    name: 'AMD Ryzen 5 7600',
    brand: 'AMD',
    price: 5190000,
    shortSpec: '6 nhân 12 luồng • AM5 • Chỉ hỗ trợ DDR5',
    socket: 'AM5',
    memorySupport: ['DDR5'],
  },
  {
    id: 'b-cpu-i7-14700k',
    slot: 'cpu',
    name: 'Intel Core i7-14700K',
    brand: 'Intel',
    price: 9890000,
    shortSpec: '20 nhân 28 luồng • LGA1700 • Dựng phim, kỹ thuật nặng',
    socket: 'LGA1700',
    memorySupport: ['DDR4', 'DDR5'],
  },

  // Mainboard
  {
    id: 'b-mb-h610-ddr4',
    slot: 'mainboard',
    name: 'Mainboard H610M-K DDR4',
    brand: 'ASUS',
    price: 1890000,
    shortSpec: 'LGA1700 • mATX • Hỗ trợ RAM DDR4',
    socket: 'LGA1700',
    memoryType: 'DDR4',
    formFactor: 'mATX',
  },
  {
    id: 'b-mb-b760m-ddr5',
    slot: 'mainboard',
    name: 'Mainboard B760M Pro WiFi DDR5',
    brand: 'MSI',
    price: 3690000,
    shortSpec: 'LGA1700 • mATX • Hỗ trợ RAM DDR5 • WiFi 6E',
    socket: 'LGA1700',
    memoryType: 'DDR5',
    formFactor: 'mATX',
  },
  {
    id: 'b-mb-b650m-am5',
    slot: 'mainboard',
    name: 'Mainboard B650M Gaming Plus AM5',
    brand: 'ASUS',
    price: 4190000,
    shortSpec: 'AM5 • mATX • Hỗ trợ RAM DDR5',
    socket: 'AM5',
    memoryType: 'DDR5',
    formFactor: 'mATX',
  },

  // RAM
  {
    id: 'b-ram-16-ddr4',
    slot: 'ram',
    name: 'RAM 16GB (2x8GB) DDR4 3200MHz',
    brand: 'Kingston',
    price: 990000,
    shortSpec: 'DDR4 • Dual Channel • Tiết kiệm chi phí',
    memoryType: 'DDR4',
  },
  {
    id: 'b-ram-32-ddr5',
    slot: 'ram',
    name: 'RAM 32GB (2x16GB) DDR5 6000MHz',
    brand: 'Corsair',
    price: 2690000,
    shortSpec: 'DDR5 • Băng thông cao cho đa nhiệm & sáng tạo',
    memoryType: 'DDR5',
  },

  // GPU
  {
    id: 'b-gpu-none',
    slot: 'gpu',
    name: 'Dùng đồ họa tích hợp (Không gắn VGA rời)',
    brand: 'Onboard',
    price: 0,
    shortSpec: 'Phù hợp văn phòng/học tập (cần CPU có iGPU)',
    recommendedPsuWatt: 400,
    lengthMm: 0,
  },
  {
    id: 'b-gpu-4060',
    slot: 'gpu',
    name: 'GeForce RTX 4060 8GB Dual OC',
    brand: 'ASUS',
    price: 7890000,
    shortSpec: '8GB GDDR6 • Khuyến nghị nguồn từ 550W • Dài 227mm',
    recommendedPsuWatt: 550,
    lengthMm: 227,
  },
  {
    id: 'b-gpu-4070s',
    slot: 'gpu',
    name: 'GeForce RTX 4070 Super 12GB',
    brand: 'Gigabyte',
    price: 16490000,
    shortSpec: '12GB GDDR6X • Khuyến nghị nguồn từ 650W • Dài 300mm',
    recommendedPsuWatt: 650,
    lengthMm: 300,
  },

  // Storage
  {
    id: 'b-ssd-500',
    slot: 'storage',
    name: 'SSD NVMe 500GB PCIe Gen4',
    brand: 'WD',
    price: 1240000,
    shortSpec: '500GB M.2 • Khởi động Windows và ứng dụng nhanh',
  },
  {
    id: 'b-ssd-1tb',
    slot: 'storage',
    name: 'SSD NVMe 1TB PCIe Gen4',
    brand: 'Samsung',
    price: 1890000,
    shortSpec: '1TB M.2 • Lưu trữ thoải mái game và dữ liệu',
  },

  // PSU
  {
    id: 'b-psu-500',
    slot: 'psu',
    name: 'Nguồn 500W 80+ White',
    brand: 'DeepCool',
    price: 950000,
    shortSpec: '500W • Phù hợp PC văn phòng hoặc VGA tiết kiệm điện',
    wattage: 500,
  },
  {
    id: 'b-psu-650',
    slot: 'psu',
    name: 'Nguồn 650W 80+ Bronze',
    brand: 'Cooler Master',
    price: 1390000,
    shortSpec: '650W • Khuyên dùng cho RTX 4060 / 4070 Super',
    wattage: 650,
  },
  {
    id: 'b-psu-750',
    slot: 'psu',
    name: 'Nguồn 750W 80+ Gold Modular',
    brand: 'Corsair',
    price: 2490000,
    shortSpec: '750W • Dư dả công suất cho cấu hình cao cấp',
    wattage: 750,
  },

  // Case
  {
    id: 'b-case-compact',
    slot: 'case',
    name: 'Case Office Compact mATX',
    brand: 'Xigmatek',
    price: 690000,
    shortSpec: 'Gọn nhẹ • Hỗ trợ VGA tối đa 270mm',
    supportedFormFactors: ['mATX'],
    maxGpuLengthMm: 270,
  },
  {
    id: 'b-case-airflow',
    slot: 'case',
    name: 'Case Airflow mATX Kính cường lực',
    brand: 'NZXT',
    price: 1590000,
    shortSpec: 'Thoáng khí • Hỗ trợ VGA tối đa 340mm',
    supportedFormFactors: ['mATX', 'ATX'],
    maxGpuLengthMm: 340,
  },

  // Cooler
  {
    id: 'b-cooler-stock',
    slot: 'cooler',
    name: 'Tản nhiệt khí tháp 4 ống đồng',
    brand: 'Thermalright',
    price: 490000,
    shortSpec: 'Hỗ trợ LGA1700 & AM5 • Vận hành êm',
    supportedSockets: ['LGA1700', 'AM5'],
  },
  {
    id: 'b-cooler-aio',
    slot: 'cooler',
    name: 'Tản nhiệt nước AIO 240mm',
    brand: 'DeepCool',
    price: 1890000,
    shortSpec: 'Hỗ trợ LGA1700 & AM5 • Tối ưu cho i7 / Ryzen cao cấp',
    supportedSockets: ['LGA1700', 'AM5'],
  },
]

export interface BuildPreset {
  id: string
  purpose: 'office-study' | 'gaming' | 'creator'
  label: string
  budgetTier: string
  description: string
  parts: Partial<Record<BuildSlotId, string>>
}

export const BUILD_PRESETS: BuildPreset[] = [
  {
    id: 'preset-office',
    purpose: 'office-study',
    label: 'Học tập & Văn phòng (~9 triệu mẫu)',
    budgetTier: 'Dưới 12 triệu',
    description: 'Mượt mà Word, Excel, trình duyệt nhiều tab và họp trực tuyến.',
    parts: {
      cpu: 'b-cpu-i3-14100',
      mainboard: 'b-mb-h610-ddr4',
      ram: 'b-ram-16-ddr4',
      gpu: 'b-gpu-none',
      storage: 'b-ssd-500',
      psu: 'b-psu-500',
      case: 'b-case-compact',
      cooler: 'b-cooler-stock',
    },
  },
  {
    id: 'preset-gaming',
    purpose: 'gaming',
    label: 'Gaming Full HD / 2K (~21 triệu mẫu)',
    budgetTier: '18 – 25 triệu',
    description: 'Cân bằng hiệu năng với i5-14400F, RTX 4060 và 32GB DDR5.',
    parts: {
      cpu: 'b-cpu-i5-14400f',
      mainboard: 'b-mb-b760m-ddr5',
      ram: 'b-ram-32-ddr5',
      gpu: 'b-gpu-4060',
      storage: 'b-ssd-1tb',
      psu: 'b-psu-650',
      case: 'b-case-airflow',
      cooler: 'b-cooler-stock',
    },
  },
  {
    id: 'preset-creator',
    purpose: 'creator',
    label: 'Sáng tạo nội dung & Kỹ thuật (~38 triệu mẫu)',
    budgetTier: 'Trên 30 triệu',
    description: 'i7-14700K đa nhân kết hợp RTX 4070 Super cho dựng phim và đồ họa.',
    parts: {
      cpu: 'b-cpu-i7-14700k',
      mainboard: 'b-mb-b760m-ddr5',
      ram: 'b-ram-32-ddr5',
      gpu: 'b-gpu-4070s',
      storage: 'b-ssd-1tb',
      psu: 'b-psu-750',
      case: 'b-case-airflow',
      cooler: 'b-cooler-aio',
    },
  },
]

export interface CompatibilityIssue {
  level: 'warning' | 'error'
  title: string
  detail: string
}

export function checkBuildCompatibility(
  selected: Partial<Record<BuildSlotId, BuildPart>>
): CompatibilityIssue[] {
  const issues: CompatibilityIssue[] = []
  const { cpu, mainboard, ram, gpu, psu, case: pcCase } = selected

  if (cpu && mainboard && cpu.socket && mainboard.socket && cpu.socket !== mainboard.socket) {
    issues.push({
      level: 'error',
      title: 'Socket CPU và Bo mạch chủ không khớp (Cảnh báo mẫu)',
      detail: `${cpu.name} dùng socket ${cpu.socket}, trong khi ${mainboard.name} dùng socket ${mainboard.socket}. Hãy đổi một trong hai linh kiện.`,
    })
  }

  if (mainboard && ram && mainboard.memoryType && ram.memoryType && mainboard.memoryType !== ram.memoryType) {
    issues.push({
      level: 'error',
      title: 'Chuẩn RAM không tương thích Bo mạch chủ (Cảnh báo mẫu)',
      detail: `${mainboard.name} chỉ hỗ trợ ${mainboard.memoryType}, không thể gắn ${ram.name} (${ram.memoryType}).`,
    })
  }

  if (cpu && ram && cpu.memorySupport && ram.memoryType && !cpu.memorySupport.includes(ram.memoryType)) {
    issues.push({
      level: 'error',
      title: 'CPU không hỗ trợ chuẩn RAM đã chọn (Cảnh báo mẫu)',
      detail: `${cpu.name} chỉ hỗ trợ ${cpu.memorySupport.join('/')}, không tương thích với ${ram.memoryType}.`,
    })
  }

  if (gpu && psu && gpu.recommendedPsuWatt && psu.wattage && psu.wattage < gpu.recommendedPsuWatt) {
    issues.push({
      level: 'warning',
      title: 'Công suất nguồn thấp hơn mức khuyến nghị (Cảnh báo mẫu)',
      detail: `${gpu.name} khuyến nghị nguồn từ ${gpu.recommendedPsuWatt}W trở lên, hiện bạn đang chọn ${psu.wattage}W.`,
    })
  }

  if (gpu && pcCase && gpu.lengthMm && pcCase.maxGpuLengthMm && gpu.lengthMm > pcCase.maxGpuLengthMm) {
    issues.push({
      level: 'error',
      title: 'Chiều dài VGA vượt quá kích thước vỏ máy (Cảnh báo mẫu)',
      detail: `${gpu.name} dài ${gpu.lengthMm}mm, vượt quá giới hạn ${pcCase.maxGpuLengthMm}mm của ${pcCase.name}.`,
    })
  }

  if (cpu && cpu.id === 'b-cpu-i5-14400f' && gpu && gpu.id === 'b-gpu-none') {
    issues.push({
      level: 'error',
      title: 'Thiếu xuất hình (Cảnh báo mẫu)',
      detail: 'CPU dòng F (i5-14400F) không có đồ họa tích hợp. Cần chọn thêm Card đồ họa rời hoặc đổi sang CPU có iGPU.',
    })
  }

  return issues
}
