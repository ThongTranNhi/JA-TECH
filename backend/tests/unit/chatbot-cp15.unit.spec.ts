import { parseChatbotMessage } from '../../src/modules/chatbot/chatbot-parser.util';

describe('CP-15 Chatbot parser', () => {
  it('parses "VGA dưới 5 triệu" with maxPrice = 4999999 (strictly less than 5M)', () => {
    const parsed = parseChatbotMessage('VGA dưới 5 triệu');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('vga');
    expect(parsed.maxPrice).toBe('4999999');
    expect(parsed.minPrice).toBeUndefined();
  });

  it('parses "RAM DDR5 32GB" with categorySlug=ram and typed specs', () => {
    const parsed = parseChatbotMessage('RAM DDR5 32GB');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('ram');
    expect(parsed.specFilters).toEqual({
      memory_type: 'DDR5',
      capacity_gb: '32',
    });
  });

  it('parses "Có RTX 4060 không?" keeping model token RTX 4060', () => {
    const parsed = parseChatbotMessage('Có RTX 4060 không?');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('vga');
    expect(parsed.q).toBe('RTX 4060');
  });

  it('parses non-accented Vietnamese and in-stock keyword', () => {
    const parsed = parseChatbotMessage('vga duoi 5 trieu con hang');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('vga');
    expect(parsed.maxPrice).toBe('4999999');
    expect(parsed.inStock).toBe(true);
  });

  it('parses inclusive price ranges and rejects reversed or overflowing ranges', () => {
    const ok = parseChatbotMessage('CPU từ 5 đến 10 triệu');
    expect(ok.intent).toBe('PRODUCT_SEARCH');
    expect(ok.categorySlug).toBe('cpu');
    expect(ok.minPrice).toBe('5000000');
    expect(ok.maxPrice).toBe('10000000');

    const reversed = parseChatbotMessage('CPU từ 10 đến 5 triệu');
    expect(reversed.intent).toBe('NEEDS_CLARIFICATION');

    const overflow = parseChatbotMessage('VGA dưới 999999999999999999 triệu');
    expect(overflow.intent).toBe('NEEDS_CLARIFICATION');
  });

  it('returns BUILD_PC_UNSUPPORTED for build PC and compatibility questions', () => {
    expect(parseChatbotMessage('Build PC 20 triệu').intent).toBe('BUILD_PC_UNSUPPORTED');
    expect(parseChatbotMessage('kiểm tra tương thích CPU và main').intent).toBe(
      'BUILD_PC_UNSUPPORTED',
    );
  });

  it('returns NEEDS_CLARIFICATION when query has no searchable intent', () => {
    expect(parseChatbotMessage('xin chào shop').intent).toBe('NEEDS_CLARIFICATION');
  });

  it('parses "VGA dưới 5,5 triệu" cleanly with maxPrice=5499999 and no q', () => {
    const parsed = parseChatbotMessage('VGA dưới 5,5 triệu');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('vga');
    expect(parsed.maxPrice).toBe('5499999');
    expect(parsed.q).toBeUndefined();
  });

  it('returns NEEDS_CLARIFICATION for duplicate bounds, missing units, bad format, or conflicting bounds', () => {
    expect(parseChatbotMessage('VGA dưới 10 triệu dưới 5 triệu').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA trên 4 triệu trên 6 triệu').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA dưới 5').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA dưới').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA từ 5 đến').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA dưới 5 triệu dưới 4').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA trên 4 triệu trên 6 triệu dưới 5 triệu').intent).toBe(
      'NEEDS_CLARIFICATION',
    );
    expect(parseChatbotMessage('VGA từ 5 đến 10 triệu trên 20 triệu').intent).toBe(
      'NEEDS_CLARIFICATION',
    );
    expect(parseChatbotMessage('CPU trên 10 triệu dưới 5 triệu').intent).toBe(
      'NEEDS_CLARIFICATION',
    );
    expect(parseChatbotMessage('RAM từ 5 đến 10').intent).toBe('NEEDS_CLARIFICATION');
    expect(parseChatbotMessage('VGA dưới abc triệu').intent).toBe('NEEDS_CLARIFICATION');
  });

  it('keeps a single lower bound combined with a single upper bound valid', () => {
    const parsed = parseChatbotMessage('VGA trên 4 triệu dưới 5 triệu');
    expect(parsed.intent).toBe('PRODUCT_SEARCH');
    expect(parsed.categorySlug).toBe('vga');
    expect(parsed.minPrice).toBe('4000001');
    expect(parsed.maxPrice).toBe('4999999');
  });
});
