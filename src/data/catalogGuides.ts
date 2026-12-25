import type { CategoryId, Product } from './products'
import { formatVnd } from '../utils/format'
import { DOCX_GUIDES, type DocxBlock } from './docxGuides'

export interface GuideImage {
  src: string
  alt: string
  caption?: string
}

export interface GuideRenderBlock {
  kind: DocxBlock['kind'] | 'img'
  text?: string
  image?: GuideImage
}

export interface CatalogGuideContent {
  title: string
  blocks: GuideRenderBlock[]
}

const DOCX_IMAGES: Record<string, GuideImage[]> = {
  Thong_tin_Laptop: [
    {
      src: '/images/laptop-studio.jpg',
      alt: 'Laptop hiện đại trên bàn làm việc',
      caption: 'Laptop mang lại tính di động và sự tiện lợi cho học tập, làm việc và giải trí',
    },
    {
      src: '/images/laptop-workstation.jpg',
      alt: 'Laptop gaming và đồ họa hiệu năng cao',
      caption: 'Các dòng laptop gaming và đồ họa trang bị GPU rời mạnh mẽ cùng màn hình tần số quét cao',
    },
    {
      src: '/images/products/laptop/legion-pro-7.png',
      alt: 'Laptop Lenovo Legion Pro 7 hiệu năng cao',
      caption: 'Lựa chọn cấu hình CPU, RAM, SSD và GPU phù hợp giúp sử dụng bền bỉ từ 3–5 năm',
    },
  ],
  Thong_tin_PC_GVN: [
    {
      src: '/images/build-pc-showcase.jpg',
      alt: 'Hệ thống PC lắp ráp hoàn chỉnh',
      caption: 'Một bộ PC hoàn chỉnh gồm thùng máy, mainboard, CPU, RAM, SSD, GPU, nguồn và tản nhiệt',
    },
    {
      src: '/images/products/pc-gaming/pc-cyberpower-rtx.png',
      alt: 'PC Gaming với hệ thống tản nhiệt và đèn RGB',
      caption: 'Cân đối cấu hình CPU, GPU rời và bộ nguồn 80 Plus theo ngân sách và nhu cầu',
    },
    {
      src: '/images/pc-components.jpg',
      alt: 'Linh kiện phần cứng bên trong máy tính để bàn',
      caption: 'Vệ sinh và bảo dưỡng định kỳ giúp hệ thống PC vận hành ổn định, bền bỉ',
    },
  ],
  Thong_tin_Mainboard_PC_Gaming: [
    {
      src: '/images/cat-mainboard.webp',
      alt: 'Mainboard bo mạch chủ PC Gaming',
      caption: 'Mainboard kết nối và điều khiển toàn bộ CPU, RAM, VGA, ổ cứng và cổng ngoại vi',
    },
    {
      src: '/images/pc-components.jpg',
      alt: 'Bo mạch chủ và các khe cắm mở rộng PCIe, RAM',
      caption: 'Lựa chọn đúng chuẩn kích thước ATX, mATX, Mini-ITX và Socket CPU phù hợp',
    },
  ],
  Thong_tin_CASE_Thung_may_tinh: [
    {
      src: '/images/cat-case.jpg',
      alt: 'Vỏ case thùng máy tính kính cường lực',
      caption: 'Vỏ case bảo vệ linh kiện, tối ưu luồng khí tản nhiệt và tạo phong cách cho góc PC',
    },
    {
      src: '/images/build-pc-showcase.jpg',
      alt: 'Không gian lắp đặt linh kiện bên trong vỏ case Mid Tower',
      caption: 'Kiểm tra kích thước mainboard, lưới lọc bụi và vị trí lắp nguồn trước khi chọn mua',
    },
  ],
  Thong_tin_Chuot_may_tinh_Chuot_Gaming: [
    {
      src: '/images/mouse-product.jpg',
      alt: 'Chuột máy tính gaming không dây',
      caption: 'Chuột gaming và chuột văn phòng với cảm biến chính xác và thiết kế ôm tay',
    },
    {
      src: '/images/peripherals-product.jpg',
      alt: 'Bộ chuột và thiết bị ngoại vi trên bàn làm việc',
      caption: 'Lựa chọn kiểu dáng Palm/Claw/Fingertip Grip, mức DPI và kết nối phù hợp thói quen',
    },
  ],
  Thong_tin_Keyboard_Ban_phim_may_tinh: [
    {
      src: '/images/keyboard-product.jpg',
      alt: 'Bàn phím cơ máy tính trên góc setup',
      caption: 'Bàn phím cơ trang bị switch độc lập cho độ bền cao và cảm giác gõ chính xác',
    },
    {
      src: '/images/products/peripherals/kb-rog-azoth.webp',
      alt: 'Bàn phím cơ không dây 75% nhỏ gọn',
      caption: 'Cân nhắc layout Full-size, TKL, 75%, 60% cùng loại switch và keycap PBT/ABS',
    },
  ],
  Thong_tin_Tai_nghe_may_tinh: [
    {
      src: '/images/peripherals-product.jpg',
      alt: 'Tai nghe máy tính và phụ kiện âm thanh',
      caption: 'Tai nghe Over-ear, On-ear và In-ear đáp ứng đa dạng nhu cầu gaming, họp online và giải trí',
    },
    {
      src: '/images/products/brands/logitech/03-logitech-tai-nghe-gaming-kh-ng-d-y-logitech-astro-a20-x-g.jpg',
      alt: 'Tai nghe gaming không dây độ trễ thấp',
      caption: 'Ưu tiên kết nối 2.4GHz/có dây cho game thủ và micro khử ồn cho giao tiếp rõ ràng',
    },
  ],
  Thong_tin_Dong_ho_thong_minh: [
    {
      src: '/images/smartwatch-product.jpg',
      alt: 'Đồng hồ thông minh theo dõi sức khỏe và thể thao',
      caption: 'Đồng hồ thông minh tích hợp cảm biến nhịp tim, SpO2, GPS và nhận thông báo tiện lợi',
    },
    {
      src: '/images/products/smartwatch/galaxy-watch-ultra.webp',
      alt: 'Đồng hồ thông minh thể thao cao cấp',
      caption: 'Đa dạng mặt đồng hồ AMOLED sắc nét, kháng nước 5ATM/10ATM và pin dùng nhiều ngày',
    },
    {
      src: '/images/products/smartwatch/garmin-forerunner-265.webp',
      alt: 'Đồng hồ thể thao GPS chuyên sâu',
      caption: 'Lựa chọn kích thước mặt, chất liệu dây đeo và thời lượng pin phù hợp thói quen sử dụng',
    },
  ],
  Thong_tin_Kinh_mat_thong_minh: [
    {
      src: '/images/smart-glasses.jpg',
      alt: 'Kính mắt thông minh tích hợp âm thanh mở và camera',
      caption: 'Kính mắt thông minh kết hợp thiết kế thời trang với loa mở, micro và trợ lý AI rảnh tay',
    },
    {
      src: '/images/products/smartglasses/rayban-meta-wayfarer-clear.webp',
      alt: 'Kính AI Ray-Ban Meta Wayfarer',
      caption: 'Ghi hình góc nhìn thứ nhất, nghe nhạc mở và điều khiển giọng nói tiện lợi khi di chuyển',
    },
    {
      src: '/images/products/smartglasses/xreal-1s-navy.webp',
      alt: 'Kính hiển thị AR màn hình ảo độ nét cao',
      caption: 'Kính AR xuất màn hình ảo Micro-OLED sắc nét qua cổng USB-C cho làm việc và giải trí',
    },
  ],
}

function buildFromDocxKey(docxKey: string): CatalogGuideContent {
  const doc = DOCX_GUIDES[docxKey]
  if (!doc) {
    return { title: 'Thông tin sản phẩm', blocks: [] }
  }
  const images = DOCX_IMAGES[docxKey] ?? []
  const blocks: GuideRenderBlock[] = []
  let h2Count = 0
  let imgIdx = 0

  for (const b of doc.blocks) {
    blocks.push({ kind: b.kind, text: b.text })
    if (b.kind === 'h2') {
      h2Count += 1
      if (h2Count % 2 === 1 && imgIdx < images.length) {
        blocks.push({ kind: 'img', image: images[imgIdx++] })
      }
    }
  }

  return {
    title: doc.title,
    blocks,
  }
}

const SIMPLE_CATEGORY_GUIDES: Partial<Record<CategoryId, CatalogGuideContent>> = {
  cpu: {
    title: 'Thông tin CPU — Bộ vi xử lý',
    blocks: [
      {
        kind: 'p',
        text: 'CPU (Central Processing Unit) là bộ não xử lý mọi tác vụ tính toán của máy tính. Lựa chọn đúng CPU theo socket, số nhân/luồng và TDP giúp hệ thống đạt hiệu năng cao và tương thích chuẩn xác với bo mạch chủ.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/cpu-product.jpg',
          alt: 'Bộ vi xử lý CPU Intel Core và AMD Ryzen',
          caption: 'CPU quyết định tốc độ xử lý đơn nhân cho game và đa nhân cho đồ họa, lập trình',
        },
      },
      { kind: 'h2', text: '1. Các thông số quan trọng khi chọn CPU' },
      {
        kind: 'li',
        text: 'Socket & tương thích Mainboard: Intel dùng LGA1700 / LGA1851; AMD dùng AM4 / AM5. CPU phải khớp đúng socket và chuẩn RAM (DDR4 hoặc DDR5) của bo mạch chủ.',
      },
      {
        kind: 'li',
        text: 'Số nhân, số luồng & xung nhịp: Xung nhịp đơn nhân cao tối ưu cho chơi game; nhiều nhân/luồng giúp dựng phim, render 3D và chạy máy ảo nhanh hơn.',
      },
      {
        kind: 'li',
        text: 'TDP & giải pháp tản nhiệt: Các dòng CPU công suất cao (như dòng K hoặc Ryzen 9) cần tản nhiệt khí tháp lớn hoặc tản nước AIO để giữ xung ổn định.',
      },
    ],
  },
  gpu: {
    title: 'Thông tin Card đồ họa (VGA)',
    blocks: [
      {
        kind: 'p',
        text: 'Card đồ họa (GPU/VGA) đảm nhiệm xử lý hình ảnh 3D, gaming ở thiết lập cao, dựng phim, thiết kế đồ họa và các tác vụ AI tăng tốc phần cứng.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/gpu-product.jpg',
          alt: 'Card đồ họa GeForce RTX hiệu năng cao',
          caption: 'Card đồ họa rời tối ưu cho gaming Full HD / 2K / 4K và xử lý đồ họa 3D',
        },
      },
      { kind: 'h2', text: '1. Tiêu chí chọn Card đồ họa phù hợp' },
      {
        kind: 'li',
        text: 'Dung lượng VRAM: 8GB VRAM đáp ứng tốt gaming Full HD; 12GB–16GB trở lên phù hợp màn hình 2K/4K, dựng phim và làm việc với các mô hình đồ họa nặng.',
      },
      {
        kind: 'li',
        text: 'Công suất nguồn & kích thước vỏ máy: Luôn đối chiếu công suất nguồn khuyến nghị (550W–850W+) và chiều dài card đồ họa so với thông số vỏ case.',
      },
    ],
  },
  ram: {
    title: 'Thông tin RAM — Bộ nhớ trong',
    blocks: [
      {
        kind: 'p',
        text: 'RAM (Random Access Memory) quyết định khả năng đa nhiệm mượt mà của máy tính. Lắp đặt theo cặp kênh đôi (Dual Channel 2×8GB hoặc 2×16GB) giúp tăng băng thông đáng kể.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/ram-product.jpg',
          alt: 'Thanh RAM DDR5 RGB hiệu năng cao',
          caption: 'RAM Dual Channel giúp tăng băng thông cho gaming và dựng phim',
        },
      },
      { kind: 'h2', text: '1. Phân biệt DDR4, DDR5 và mức dung lượng' },
      {
        kind: 'li',
        text: '16GB (2×8GB) là mức tiêu chuẩn cho học tập, văn phòng và gaming phổ thông.',
      },
      {
        kind: 'li',
        text: '32GB–64GB DDR5 bus 5600–6400MHz lý tưởng cho dựng phim, đồ họa 3D, lập trình và chạy nhiều ứng dụng nặng cùng lúc.',
      },
    ],
  },
  storage: {
    title: 'Thông tin SSD & Ổ cứng',
    blocks: [
      {
        kind: 'p',
        text: 'Ổ cứng SSD NVMe PCIe Gen4/Gen5 mang lại tốc độ đọc ghi vượt trội, rút ngắn thời gian khởi động hệ điều hành, mở phần mềm và tải màn chơi.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/ssd-product.jpg',
          alt: 'Ổ cứng SSD NVMe M.2 tốc độ cao',
          caption: 'SSD NVMe PCIe Gen4 rút ngắn thời gian khởi động và tải ứng dụng',
        },
      },
      { kind: 'h2', text: '1. Chọn chuẩn SSD & dung lượng hợp lý' },
      {
        kind: 'li',
        text: 'Chuẩn M.2 2280 NVMe PCIe Gen4 hiện là lựa chọn cân bằng giữa tốc độ cao (3.500–7.000 MB/s) và chi phí.',
      },
      {
        kind: 'li',
        text: 'Dung lượng 500GB–1TB đáp ứng tốt nhu cầu cài Windows và game/ứng dụng; 2TB trở lên phù hợp lưu trữ thư viện media lớn.',
      },
    ],
  },
  monitor: {
    title: 'Thông tin Màn hình máy tính',
    blocks: [
      {
        kind: 'p',
        text: 'Màn hình phù hợp giúp trải nghiệm làm việc thoải mái, màu sắc trung thực khi thiết kế và chuyển động sắc nét trong các tựa game tốc độ cao.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/monitor-product.jpg',
          alt: 'Màn hình gaming và đồ họa tần số quét cao',
          caption: 'Màn hình IPS/OLED mang lại màu sắc chuẩn xác và chuyển động mượt mà',
        },
      },
      { kind: 'h2', text: '1. Thông số màn hình cần quan tâm' },
      {
        kind: 'li',
        text: 'Kích thước & độ phân giải: 24 inch Full HD gọn gàng; 27 inch 2K (QHD) hoặc 32–34 inch UltraWide cho không gian làm việc rộng rãi.',
      },
      {
        kind: 'li',
        text: 'Tấm nền & tần số quét: IPS/OLED cho góc nhìn rộng và màu chuẩn; 144Hz–240Hz+ cho phản hồi mượt mà khi chơi game.',
      },
    ],
  },
  smartwatch: {
    title: 'Thông tin Đồng hồ thông minh',
    blocks: [
      {
        kind: 'p',
        text: 'Đồng hồ thông minh hỗ trợ theo dõi sức khỏe, nhịp tim, giấc ngủ, định vị GPS luyện tập thể thao và nhận thông báo nhanh từ điện thoại.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/smartwatch-product.jpg',
          alt: 'Đồng hồ thông minh theo dõi sức khỏe và thể thao',
          caption: 'Theo dõi nhịp tim, GPS luyện tập và thông báo tiện lợi hàng ngày',
        },
      },
      { kind: 'h2', text: '1. Tiêu chí chọn Đồng hồ thông minh' },
      {
        kind: 'li',
        text: 'Thời lượng pin, chuẩn kháng nước (5ATM / 10ATM) và độ sáng màn hình AMOLED/MIP khi dùng ngoài trời.',
      },
      {
        kind: 'li',
        text: 'Khả năng tương thích với hệ điều hành điện thoại và hệ sinh thái ứng dụng luyện tập.',
      },
    ],
  },
  smartglasses: {
    title: 'Thông tin Kính thông minh & AR',
    blocks: [
      {
        kind: 'p',
        text: 'Kính thông minh kết hợp âm thanh mở, camera rảnh tay, trợ lý AI hoặc màn hình ảo Micro-OLED phóng đại cho giải trí và làm việc di động.',
      },
      {
        kind: 'img',
        image: {
          src: '/images/smart-glasses.jpg',
          alt: 'Kính thông minh tích hợp âm thanh và màn hình AR',
          caption: 'Trải nghiệm âm thanh mở và màn hình ảo độ nét cao gọn nhẹ',
        },
      },
      { kind: 'h2', text: '1. Các dòng kính thông minh tiêu biểu' },
      {
        kind: 'li',
        text: 'Kính AI & Camera (như Ray-Ban Meta, Rokid): Tích hợp loa, micro lọc ồn và ghi hình góc nhìn thứ nhất.',
      },
      {
        kind: 'li',
        text: 'Kính hiển thị AR (như XREAL): Kết nối USB-C xuất màn hình ảo kích thước lớn độ nét cao từ laptop hoặc điện thoại.',
      },
    ],
  },
}

function getGuideForCategoryOrKeyword(categoryId: string, keyword: string): CatalogGuideContent | null {
  const kw = keyword.trim().toLowerCase()
  if (kw) {
    if (/chuột|mouse/.test(kw)) return buildFromDocxKey('Thong_tin_Chuot_may_tinh_Chuot_Gaming')
    if (/bàn phím|keyboard|keychron|rk\d/.test(kw)) return buildFromDocxKey('Thong_tin_Keyboard_Ban_phim_may_tinh')
    if (/tai nghe|headset|earbud|iem/.test(kw)) return buildFromDocxKey('Thong_tin_Tai_nghe_may_tinh')
    if (/case|vỏ máy|thùng máy/.test(kw)) return buildFromDocxKey('Thong_tin_CASE_Thung_may_tinh')
    if (/mainboard|bo mạch chủ/.test(kw)) return buildFromDocxKey('Thong_tin_Mainboard_PC_Gaming')
    if (/laptop|notebook|macbook/.test(kw)) return buildFromDocxKey('Thong_tin_Laptop')
    if (/pc gaming|bộ pc/.test(kw)) return buildFromDocxKey('Thong_tin_PC_GVN')
    if (/đồng hồ|smartwatch|garmin|watch/.test(kw)) return buildFromDocxKey('Thong_tin_Dong_ho_thong_minh')
    if (/kính|smartglasses|ray-ban|xreal|rokid/.test(kw)) return buildFromDocxKey('Thong_tin_Kinh_mat_thong_minh')
  }

  if (categoryId === 'laptop') return buildFromDocxKey('Thong_tin_Laptop')
  if (categoryId === 'pc-gaming') return buildFromDocxKey('Thong_tin_PC_GVN')
  if (categoryId === 'mainboard') return buildFromDocxKey('Thong_tin_Mainboard_PC_Gaming')
  if (categoryId === 'psu-case-cooling') return buildFromDocxKey('Thong_tin_CASE_Thung_may_tinh')
  if (categoryId === 'peripherals') return buildFromDocxKey('Thong_tin_Chuot_may_tinh_Chuot_Gaming')
  if (categoryId === 'smartwatch') return buildFromDocxKey('Thong_tin_Dong_ho_thong_minh')
  if (categoryId === 'smartglasses') return buildFromDocxKey('Thong_tin_Kinh_mat_thong_minh')

  if (categoryId !== 'all' && categoryId in SIMPLE_CATEGORY_GUIDES) {
    return SIMPLE_CATEGORY_GUIDES[categoryId as CategoryId] ?? null
  }
  return null
}

export function buildCatalogGuide({
  categoryId,
  keyword,
  pageTitle,
  matchingProducts,
}: {
  categoryId: string
  keyword: string
  pageTitle: string
  matchingProducts: Product[]
}): CatalogGuideContent {
  const trimmedKw = keyword.trim()
  const base = getGuideForCategoryOrKeyword(categoryId, trimmedKw)

  const brands = Array.from(new Set(matchingProducts.map((p) => p.brand))).slice(0, 8)
  let minPrice = Infinity
  let maxPrice = 0
  for (const p of matchingProducts) {
    if (p.price < minPrice) minPrice = p.price
    if (p.price > maxPrice) maxPrice = p.price
  }
  const hasPrices = matchingProducts.length > 0 && minPrice <= maxPrice
  const topSamples = matchingProducts.slice(0, 4)

  const summaryBlocks: GuideRenderBlock[] = []
  if (matchingProducts.length > 0) {
    summaryBlocks.push({
      kind: 'h2',
      text: trimmedKw
        ? `Tổng hợp sản phẩm theo từ khóa "${trimmedKw}"`
        : 'Tổng quan sản phẩm đang hiển thị',
    })
    summaryBlocks.push({
      kind: 'li',
      text: `Số lượng sản phẩm phù hợp hiện có: ${matchingProducts.length} sản phẩm${brands.length > 0 ? ` từ các thương hiệu ${brands.join(', ')}` : ''}.`,
    })
    if (hasPrices) {
      summaryBlocks.push({
        kind: 'li',
        text: `Khoảng giá tham khảo trong danh sách: từ ${formatVnd(minPrice)} đến ${formatVnd(maxPrice)}.`,
      })
    }
    if (topSamples.length > 0) {
      summaryBlocks.push({
        kind: 'li',
        text: `Một số mẫu tiêu biểu: ${topSamples.map((p) => `${p.name} (${formatVnd(p.price)})`).join('; ')}.`,
      })
    }
  }

  if (base) {
    return {
      title: base.title,
      blocks: [...base.blocks, ...summaryBlocks],
    }
  }

  if (trimmedKw) {
    return {
      title: `Thông tin về "${trimmedKw}"`,
      blocks: [
        {
          kind: 'p',
          text: `Tổng hợp thông tin tìm kiếm cho "${trimmedKw}" trong nhóm ${pageTitle} dựa trên các sản phẩm và thông số kỹ thuật hiện có tại JATech.`,
        },
        ...summaryBlocks,
      ],
    }
  }

  return {
    title: `Thông tin ${pageTitle}`,
    blocks: [
      {
        kind: 'p',
        text: `Khám phá tổng quan các dòng sản phẩm trong danh mục ${pageTitle} tại JATech để lựa chọn cấu hình, thương hiệu và mức giá phù hợp nhất với nhu cầu.`,
      },
      ...summaryBlocks,
    ],
  }
}
