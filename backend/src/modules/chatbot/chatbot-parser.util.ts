import { ChatbotIntent } from './dto/chatbot-query.dto';

const MAX_DECIMAL_15_0 = 999_999_999_999_999n;

export interface ParsedChatbotQuery {
  intent: ChatbotIntent;
  clarificationMessage?: string;
  categorySlug?: string;
  q?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock: boolean;
  specFilters: Record<string, string>;
  criteriaSummary: string[];
}

/** Removes Vietnamese diacritics and lowercases while keeping digits and model tokens intact. */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAmountToVnd(numStr: string, unitRaw: string): bigint | null {
  const normalizedNum = numStr.replace(',', '.');
  if (!/^\d+(?:\.\d{1,3})?$/.test(normalizedNum)) {
    return null;
  }

  let multiplier = 1n;
  if (unitRaw === 'ty') {
    multiplier = 1_000_000_000n;
  } else if (unitRaw === 'trieu' || unitRaw === 'tr') {
    multiplier = 1_000_000n;
  } else if (unitRaw === 'nghin' || unitRaw === 'ngan' || unitRaw === 'k') {
    multiplier = 1_000n;
  } else {
    return null;
  }

  const [intPart, fracPart = ''] = normalizedNum.split('.');
  const scale = BigInt(10 ** fracPart.length);
  const numerator = BigInt(intPart + fracPart) * multiplier;
  const vnd = numerator / scale;
  if (vnd <= 0n || vnd > MAX_DECIMAL_15_0) {
    return null;
  }
  return vnd;
}

const CATEGORY_PATTERNS: ReadonlyArray<{ slug: string; regex: RegExp; label: string }> = [
  { slug: 'vga', regex: /\b(vga|gpu|card do hoa|card man hinh)\b/, label: 'VGA' },
  { slug: 'cpu', regex: /\b(cpu|vi xu ly|chip|ryzen|core i[3579]|core ultra)\b/, label: 'CPU' },
  { slug: 'mainboard', regex: /\b(mainboard|bo mach chu|main)\b/, label: 'Mainboard' },
  { slug: 'ram', regex: /\b(ram|bo nho trong)\b/, label: 'RAM' },
  { slug: 'ssd-hdd', regex: /\b(ssd|hdd|o cung|nvme)\b/, label: 'SSD/HDD' },
  { slug: 'psu', regex: /\b(psu|nguon may tinh|nguon)\b/, label: 'PSU' },
  { slug: 'case', regex: /\b(case|vo may|thung may)\b/, label: 'Case' },
  { slug: 'cooler', regex: /\b(tan nhiet|cooler|aio)\b/, label: 'Tản nhiệt' },
  {
    slug: 'peripherals',
    regex: /\b(ban phim|keyboard|chuot|mouse|tai nghe|headset|ngoai vi)\b/,
    label: 'Thiết bị ngoại vi',
  },
];

const MODEL_PATTERN =
  /\b(?:rtx|gtx|rx)\s*\d{3,4}(?:\s*(?:ti|super|xt))?|\bi[3579][-\s]?\d{4,5}[a-z]{0,2}|\bryzen\s*[3579]\s*\d{4}[a-z0-9]*\b/i;

const BUILD_PC_PATTERN =
  /\b(build pc|lap pc|rap pc|tu van cau hinh|cau hinh pc|len cau hinh|tuong thich|compatibility)\b/;

/** Parses a Vietnamese/English customer query into structured catalog search criteria. */
export function parseChatbotMessage(rawMessage: string): ParsedChatbotQuery {
  const trimmed = rawMessage.trim();
  const normalized = normalizeVietnamese(trimmed);
  const specFilters: Record<string, string> = {};
  const criteriaSummary: string[] = [];

  if (BUILD_PC_PATTERN.test(normalized)) {
    return {
      intent: 'BUILD_PC_UNSUPPORTED',
      inStock: false,
      specFilters,
      criteriaSummary,
    };
  }

  let categorySlug: string | undefined;
  for (const cat of CATEGORY_PATTERNS) {
    if (cat.regex.test(normalized)) {
      categorySlug = cat.slug;
      criteriaSummary.push(cat.label);
      break;
    }
  }

  // If a GPU model like "RTX 4060" is mentioned without explicit "VGA", infer categorySlug = vga
  // only when no conflicting category was matched.
  const modelMatch = MODEL_PATTERN.exec(normalized);
  let extractedModel: string | undefined;
  if (modelMatch) {
    extractedModel = modelMatch[0].toUpperCase().replace(/\s+/g, ' ');
    if (!categorySlug) {
      if (/^(RTX|GTX|RX)\b/i.test(extractedModel)) {
        categorySlug = 'vga';
      } else if (/^(I[3579]|RYZEN)\b/i.test(extractedModel)) {
        categorySlug = 'cpu';
      }
    }
  }

  // Parse ALL budget clauses globally before keyword extraction so no malformed or conflicting bound slips through.
  let minBound: bigint | undefined;
  let maxBound: bigint | undefined;
  let budgetCleaned = normalized;

  const clarifyBudget = (clarificationMessage: string): ParsedChatbotQuery => ({
    intent: 'NEEDS_CLARIFICATION',
    clarificationMessage,
    inStock: false,
    specFilters,
    criteriaSummary,
  });

  // 1. Scan all "tu X den Y" range clauses (including incomplete/missing-operand forms).
  const rangeGlobal =
    /\btu\s+(\d+(?:[.,]\d+)?)\s*(ty|trieu|tr|nghin|ngan|k)?\s+(?:den|-)\s+(\d+(?:[.,]\d+)?)\s*(ty|trieu|tr|nghin|ngan|k)?\b/g;
  const rangeMatches = Array.from(budgetCleaned.matchAll(rangeGlobal));
  if (rangeMatches.length > 1) {
    return clarifyBudget(
      'Câu hỏi có nhiều khoảng giá lặp lại. Bạn vui lòng nêu rõ một khoảng giá duy nhất (vd: "VGA từ 5 đến 10 triệu").',
    );
  }
  for (const m of rangeMatches) {
    const unit2 = m[4];
    const unit1 = m[2] || unit2;
    if (!unit2 || !unit1) {
      return clarifyBudget(
        'Mức ngân sách đang thiếu đơn vị (triệu/k). Bạn vui lòng nhập rõ ví dụ: "từ 5 đến 10 triệu" nhé.',
      );
    }
    const minVal = parseAmountToVnd(m[1], unit1);
    const maxVal = parseAmountToVnd(m[3], unit2);
    if (minVal === null || maxVal === null) {
      return clarifyBudget(
        'Mình chưa hiểu rõ mức ngân sách bạn muốn tìm (hoặc số tiền vượt giới hạn hỗ trợ). Bạn vui lòng nhập lại ví dụ: "từ 5 đến 10 triệu" nhé.',
      );
    }
    if (minVal > maxVal) {
      return clarifyBudget(
        'Khoảng giá bạn nhập đang bị đảo ngược (giá tối thiểu lớn hơn giá tối đa). Bạn vui lòng nhập lại theo dạng "từ 5 đến 10 triệu" nhé.',
      );
    }
    minBound = minBound === undefined || minVal > minBound ? minVal : minBound;
    maxBound = maxBound === undefined || maxVal < maxBound ? maxVal : maxBound;
    budgetCleaned = budgetCleaned.replace(m[0], ' ');
    criteriaSummary.push(`giá ${minVal.toString()} - ${maxVal.toString()} VND`);
  }

  // Reject any leftover/incomplete "tu ... den" clause (e.g. "VGA từ 5 đến").
  if (/\btu\s+[^\s]+\s+(?:den|-)\b/.test(budgetCleaned) || /\btu\s+(?:den|-)\b/.test(budgetCleaned)) {
    return clarifyBudget(
      'Khoảng giá bạn nhập chưa đầy đủ. Bạn vui lòng nhập rõ ví dụ: "từ 5 đến 10 triệu" nhé.',
    );
  }

  // 2. Scan ALL "duoi <amount> <unit>" clauses globally.
  const underGlobal = /\bduoi\b(?:\s+(\S+)(?:\s*(ty|trieu|tr|nghin|ngan|k))?)?/g;
  const underMatches = Array.from(budgetCleaned.matchAll(underGlobal));
  if (underMatches.length > 1) {
    return clarifyBudget(
      'Câu hỏi có nhiều cận giá "dưới" lặp lại. Bạn vui lòng nêu rõ một mức giá tối đa duy nhất (vd: "VGA dưới 5 triệu").',
    );
  }
  for (const m of underMatches) {
    if (!m[1] || !m[2]) {
      return clarifyBudget(
        'Mức ngân sách tối đa đang thiếu số tiền, đơn vị hoặc sai định dạng. Bạn vui lòng nhập rõ ví dụ: "VGA dưới 5 triệu".',
      );
    }
    const cap = parseAmountToVnd(m[1], m[2]);
    if (cap === null || cap <= 1n) {
      return clarifyBudget(
        'Mức ngân sách tối đa chưa hợp lệ. Bạn vui lòng nhập rõ đơn vị (vd: "VGA dưới 5 triệu").',
      );
    }
    const strictMax = cap - 1n;
    maxBound = maxBound === undefined || strictMax < maxBound ? strictMax : maxBound;
    budgetCleaned = budgetCleaned.replace(m[0], ' ');
    criteriaSummary.push(`dưới ${cap.toString()} VND`);
  }

  // 3. Scan ALL "tren <amount> <unit>" clauses globally.
  const overGlobal = /\btren\b(?:\s+(\S+)(?:\s*(ty|trieu|tr|nghin|ngan|k))?)?/g;
  const overMatches = Array.from(budgetCleaned.matchAll(overGlobal));
  if (overMatches.length > 1) {
    return clarifyBudget(
      'Câu hỏi có nhiều cận giá "trên" lặp lại. Bạn vui lòng nêu rõ một mức giá tối thiểu duy nhất (vd: "VGA trên 4 triệu").',
    );
  }
  for (const m of overMatches) {
    if (!m[1] || !m[2]) {
      return clarifyBudget(
        'Mức ngân sách tối thiểu đang thiếu số tiền, đơn vị hoặc sai định dạng. Bạn vui lòng nhập rõ ví dụ: "CPU trên 5 triệu".',
      );
    }
    const floor = parseAmountToVnd(m[1], m[2]);
    if (floor === null || floor >= MAX_DECIMAL_15_0) {
      return clarifyBudget(
        'Mức ngân sách tối thiểu chưa hợp lệ. Bạn vui lòng nhập rõ đơn vị (vd: "CPU trên 5 triệu").',
      );
    }
    const strictMin = floor + 1n;
    minBound = minBound === undefined || strictMin > minBound ? strictMin : minBound;
    budgetCleaned = budgetCleaned.replace(m[0], ' ');
    criteriaSummary.push(`trên ${floor.toString()} VND`);
  }

  // Reject any leftover unparsed budget keywords.
  if (/\b(duoi|tren)\b/.test(budgetCleaned)) {
    return clarifyBudget(
      'Mức ngân sách chưa rõ ràng. Bạn vui lòng nhập lại ví dụ: "VGA dưới 5 triệu" hoặc "CPU từ 5 đến 10 triệu".',
    );
  }

  // Reject conflicting combined bounds (e.g. "trên 4 triệu trên 6 triệu dưới 5 triệu").
  if (minBound !== undefined && maxBound !== undefined && minBound > maxBound) {
    return clarifyBudget(
      'Khoảng giá bạn nhập đang mâu thuẫn (giá tối thiểu lớn hơn giá tối đa). Bạn vui lòng nhập lại nhé.',
    );
  }

  const minPrice = minBound?.toString();
  const maxPrice = maxBound?.toString();

  const inStock = /\b(con hang|san hang|in stock|co san)\b/.test(normalized);
  if (inStock) {
    criteriaSummary.push('còn hàng');
  }

  // Extract typed spec filters ONLY when a compatible category is identified.
  if (categorySlug === 'ram') {
    const ddr = /\b(ddr4|ddr5)\b/.exec(normalized);
    if (ddr) {
      specFilters.memory_type = ddr[1].toUpperCase();
      criteriaSummary.push(specFilters.memory_type);
    }
    const cap = /\b(\d{1,3})\s*gb\b/.exec(normalized);
    if (cap) {
      specFilters.capacity_gb = cap[1];
      criteriaSummary.push(`${cap[1]}GB`);
    }
  } else if (categorySlug === 'cpu' || categorySlug === 'mainboard') {
    const socket = /\b(am5|am4|lga1700|lga1851)\b/.exec(normalized);
    if (socket) {
      specFilters.socket = socket[1].toUpperCase();
      criteriaSummary.push(`Socket ${specFilters.socket}`);
    }
  } else if (categorySlug === 'vga') {
    const vram = /\b(\d{1,2})\s*gb\b/.exec(normalized);
    if (vram) {
      specFilters.vram_gb = vram[1];
      criteriaSummary.push(`${vram[1]}GB VRAM`);
    }
  } else if (categorySlug === 'psu') {
    const watt = /\b(\d{3,4})\s*w\b/.exec(normalized);
    if (watt) {
      specFilters.wattage_w = watt[1];
      criteriaSummary.push(`${watt[1]}W`);
    }
  } else if (categorySlug === 'ssd-hdd') {
    if (/\bnvme\b/.test(normalized)) {
      specFilters.storage_type = 'NVMe';
      criteriaSummary.push('NVMe');
    } else if (/\bsata\b/.test(normalized)) {
      specFilters.storage_type = 'SATA_SSD';
      criteriaSummary.push('SATA_SSD');
    } else if (/\bhdd\b/.test(normalized)) {
      specFilters.storage_type = 'HDD';
      criteriaSummary.push('HDD');
    }
  }

  // Extract keyword search `q` when not purely category/budget/spec.
  let q: string | undefined;
  if (extractedModel) {
    q = extractedModel;
    criteriaSummary.push(extractedModel);
  } else if (!categorySlug || Object.keys(specFilters).length === 0) {
    const stripped = budgetCleaned
      .replace(/\b(xin|chao|hello|hi|oi|ad|admin|nhe|nha|co|khong|tim|mua|muon|cho|hoi|tu|van|giup|minh|shop|ja-tech|duoi|tren|den|trieu|tr|nghin|ngan|ty|con|hang|san|gia|tam|khoang|bao|nhieu|loai|ban|nao|san pham|linh kien|o)\b/g, ' ')
      .replace(/\b(vga|gpu|card do hoa|card man hinh|cpu|vi xu ly|chip|mainboard|bo mach chu|main|ram|bo nho trong|ssd|hdd|o cung|psu|nguon may tinh|nguon|case|vo may|thung may|tan nhiet|cooler|aio|ban phim|keyboard|chuot|mouse|tai nghe|headset|ngoai vi)\b/g, ' ')
      .replace(/\b\d+(?:[.,]\d+)?\s*(?:gb|w|hz|mm|k)?\b/g, (m) => (m.trim().length <= 4 && /^\d+$/.test(m.trim()) ? ' ' : m))
      .replace(/[?!.,;:()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (stripped.length >= 2) {
      q = stripped;
      criteriaSummary.push(`"${stripped}"`);
    }
  }

  if (!categorySlug && !q && !minPrice && !maxPrice && !inStock) {
    return {
      intent: 'NEEDS_CLARIFICATION',
      clarificationMessage:
        'Mình chưa rõ bạn đang tìm linh kiện nào. Bạn có thể hỏi ví dụ: "VGA dưới 5 triệu", "RAM DDR5 32GB" hoặc "Có RTX 4060 không?".',
      inStock: false,
      specFilters,
      criteriaSummary,
    };
  }

  return {
    intent: 'PRODUCT_SEARCH',
    categorySlug,
    q,
    minPrice,
    maxPrice,
    inStock,
    specFilters,
    criteriaSummary,
  };
}
