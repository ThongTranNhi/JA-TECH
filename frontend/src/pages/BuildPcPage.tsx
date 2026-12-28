import { useState, useMemo, useEffect } from 'react'
import { readOperations } from '../data/adminOperations'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  Bookmark,
  BriefcaseBusiness,
  CircuitBoard,
  Cpu,
  Fan,
  Gamepad2,
  HardDrive,
  MemoryStick,
  Monitor,
  Palette,
  ShoppingCart,
  RotateCcw,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  BUILD_PARTS,
  BUILD_PRESETS,
  BUILD_SLOTS,
  checkBuildCompatibility,
  type BuildPart,
  type BuildSlotId,
} from '../data/buildPc'
import { formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { useCatalog } from '../hooks/useCatalog'
import { ProductCard } from '../components/ProductCard'

interface SavedBuild {
  id: string
  name: string
  total: number
  partNames: string[]
}

const SAVED_BUILDS_KEY = 'jatech-saved-builds-v1'

export function BuildPcPage() {
  const { snapshot: { products } } = useCatalog()
  const [presets] = useState(() => [...BUILD_PRESETS, ...readOperations().presets])
  const { addItem } = useCart()
  const [selectedPurpose, setSelectedPurpose] = useState<'office-study' | 'gaming' | 'creator'>('gaming')
  const [selectedPresetId, setSelectedPresetId] = useState(BUILD_PRESETS[1].id)
  const [budgetTarget, setBudgetTarget] = useState<number>(25000000)
  const [selectedIds, setSelectedIds] = useState<Partial<Record<BuildSlotId, string>>>(() => {
    return BUILD_PRESETS[1].parts
  })
  const [savedMessage, setSavedMessage] = useState<string>('')
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_BUILDS_KEY)
      return raw ? (JSON.parse(raw) as SavedBuild[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(savedBuilds))
    } catch {
      // Ignore storage errors
    }
  }, [savedBuilds])

  const selectedParts = useMemo(() => {
    const map: Partial<Record<BuildSlotId, BuildPart>> = {}
    for (const slot of BUILD_SLOTS) {
      const partId = selectedIds[slot.id]
      if (partId) {
        const found = BUILD_PARTS.find((p) => p.id === partId)
        if (found) map[slot.id] = found
      }
    }
    return map
  }, [selectedIds])

  const totalPrice = useMemo(() => {
    return Object.values(selectedParts).reduce((sum, part) => sum + (part?.price ?? 0), 0)
  }, [selectedParts])

  const compatibilityIssues = useMemo(
    () => checkBuildCompatibility(selectedParts),
    [selectedParts]
  )

  function applyPreset(presetId: string) {
    const preset = presets.find((p) => p.id === presetId)
    if (!preset) return
    setSelectedPurpose(preset.purpose)
    setSelectedPresetId(preset.id)
    setSelectedIds(preset.parts)
    setSavedMessage('')
  }

  function handleSelectPart(slot: BuildSlotId, partId: string) {
    setSelectedPresetId('')
    setSelectedIds((prev) => ({
      ...prev,
      [slot]: partId || undefined,
    }))
    setSavedMessage('')
  }

  function handleReset() {
    setSelectedPresetId('')
    setSelectedIds({})
    setSavedMessage('')
  }

  function handleSaveBuild() {
    const partsList = Object.values(selectedParts).filter((p): p is BuildPart => Boolean(p))
    if (partsList.length === 0) return
    const newBuild: SavedBuild = {
      id: `build-${Date.now()}`,
      name: `Cấu hình ${selectedPurpose === 'gaming' ? 'Gaming' : selectedPurpose === 'creator' ? 'Sáng tạo' : 'Văn phòng'} (${partsList.length} món)`,
      total: totalPrice,
      partNames: partsList.map((p) => p.name),
    }
    setSavedBuilds((prev) => [newBuild, ...prev].slice(0, 5))
    setSavedMessage('Đã lưu cấu hình mẫu vào trình duyệt.')
  }

  function handleAddBuildToCart() {
    const partsList = Object.values(selectedParts).filter((p): p is BuildPart => Boolean(p))
    if (partsList.length === 0) return
    addItem({
      key: `custom-build-${Date.now()}`,
      productId: 'custom-build',
      name: `Bộ PC tự chọn (${partsList.length} linh kiện - Mẫu)`,
      variantLabel: `Mục đích: ${
        selectedPurpose === 'gaming'
          ? 'PC Gaming'
          : selectedPurpose === 'creator'
            ? 'Sáng tạo nội dung'
            : 'Học tập & Văn phòng'
      }`,
      price: totalPrice,
      image: '/images/build-pc-showcase.jpg',
      href: '/build-pc',
      isCustomBuild: true,
      buildSummary: partsList.map((p) => `${p.name} (${formatVnd(p.price)})`),
    })
  }

  const overBudget = totalPrice > budgetTarget
  const requiredMissing = BUILD_SLOTS.filter((slot) => slot.required && !selectedIds[slot.id]).length
  const selectedCount = Object.keys(selectedParts).length
  const budgetProgress = Math.min((totalPrice / budgetTarget) * 100, 100)
  const recommendedPcs = products.filter((product) => product.category === 'pc-gaming').slice(0, 3)

  return (
    <div className="min-h-screen bg-jt-sand-tint text-black">
      <main className="mx-auto max-w-7xl px-4 py-7 pb-24 sm:px-6 sm:py-10 lg:px-8 lg:pb-10">
        <nav aria-label="Đường dẫn" className="text-xs font-medium text-jt-slate">
          <Link to="/" className="transition-colors hover:text-jt-burgundy">Trang chủ</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-jt-navy">Build PC</span>
        </nav>

        <header className="mt-4 flex flex-col justify-between gap-5 border-b border-jt-slate/20 pb-6 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-jt-burgundy">JATech Workbench · Tùy chọn cấu hình</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] text-jt-navy sm:text-4xl">Tự dựng cấu hình PC</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-jt-slate sm:text-base">
              Chọn theo nhu cầu, điều chỉnh từng linh kiện và theo dõi ngân sách trong cùng một nơi.
              Giá cùng trạng thái tương thích hiện là dữ liệu mẫu.
            </p>
          </div>
          <a href="#build-components" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-jt-burgundy px-5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy focus-visible:ring-offset-2">
            Bắt đầu chọn linh kiện <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </header>

        <section aria-labelledby="build-presets-heading" className="mt-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-jt-slate">Bắt đầu nhanh</p>
              <h2 id="build-presets-heading" className="mt-1 font-display text-xl font-extrabold text-jt-navy sm:text-2xl">Chọn theo nhu cầu sử dụng</h2>
              <p className="mt-1 text-sm text-jt-slate">Chọn gợi ý để điền linh kiện mẫu, sau đó tùy chỉnh từng món.</p>
            </div>
            <label htmlFor="budget-select" className="flex items-center gap-3 text-sm font-semibold text-jt-navy">
              Ngân sách mục tiêu
              <select
                id="budget-select"
                value={budgetTarget}
                onChange={(e) => setBudgetTarget(Number(e.target.value))}
                className="min-h-10 rounded-xl border border-jt-slate/25 bg-white px-3 text-sm font-bold text-jt-navy outline-none transition focus:border-jt-burgundy focus:ring-2 focus:ring-jt-burgundy/15"
              >
                <option value={12000000}>~12 triệu (Mẫu)</option>
                <option value={25000000}>~25 triệu (Mẫu)</option>
                <option value={35000000}>~35 triệu (Mẫu)</option>
                <option value={50000000}>~50 triệu (Mẫu)</option>
              </select>
            </label>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {presets.map((preset) => {
              const active = selectedPresetId === preset.id
              const presetImage = products.find((product) => product.category === 'pc-gaming' && product.needs.includes(preset.purpose))?.image
              const PurposeIcon = preset.purpose === 'gaming' ? Gamepad2 : preset.purpose === 'creator' ? Palette : BriefcaseBusiness
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset.id)}
                  className={`group flex min-h-[150px] items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-navy focus-visible:ring-offset-2 sm:p-5 ${
                    active
                      ? 'border-jt-burgundy bg-jt-sand shadow-sm'
                      : 'border-jt-slate/15 bg-white hover:border-jt-navy/35 hover:shadow-sm'
                  }`}
                >
                  <span className="flex h-[86px] w-[104px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-jt-burgundy-pastel/50 p-1">
                    {presetImage ? <img src={presetImage} alt="" className="h-full w-full object-contain mix-blend-multiply" /> : <PurposeIcon className="h-9 w-9 text-jt-navy" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-jt-slate">{preset.budgetTier}</span>
                    <span className="mt-1 block font-display text-base font-extrabold leading-snug text-jt-navy">{preset.label.split(' (')[0]}</span>
                    <span className="mt-1 block text-xs leading-5 text-jt-slate">{preset.description}</span>
                    <span className="mt-2 inline-flex rounded-full bg-jt-sand px-2.5 py-1 text-[11px] font-bold text-jt-burgundy">{active ? 'Đang chọn' : 'Xem cấu hình'}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div id="build-components" className="mt-8 grid scroll-mt-28 gap-5 lg:grid-cols-12 lg:gap-6">
          <section aria-labelledby="components-heading" className="min-w-0 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-jt-slate/20 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-jt-slate">Tùy chỉnh từng món</p>
                <h2 id="components-heading" className="mt-1 font-display text-xl font-extrabold text-jt-navy">Linh kiện cấu hình</h2>
              </div>
              <span className="text-xs font-semibold text-jt-slate">Đã chọn {selectedCount}/{BUILD_SLOTS.length} nhóm</span>
            </div>

            <div className="space-y-2.5">
              {BUILD_SLOTS.map((slot) => {
                const options = BUILD_PARTS.filter((part) => part.slot === slot.id)
                const currentId = selectedIds[slot.id] ?? ''
                const currentPart = selectedParts[slot.id]
                const SlotIcon = {
                  cpu: Cpu,
                  mainboard: CircuitBoard,
                  ram: MemoryStick,
                  gpu: Monitor,
                  storage: HardDrive,
                  psu: Zap,
                  case: Box,
                  cooler: Fan,
                }[slot.id]

                return (
                  <article key={slot.id} className={`rounded-2xl border bg-white p-4 transition-colors sm:p-5 ${currentPart ? 'border-jt-slate/20' : 'border-dashed border-jt-slate/25'}`}>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(220px,320px)] sm:items-center sm:gap-5">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${currentPart ? 'bg-jt-burgundy text-jt-sand' : 'bg-jt-sand text-jt-slate'}`}>
                          <SlotIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <label htmlFor={`slot-${slot.id}`} className="font-display text-sm font-extrabold text-jt-navy">{slot.label.replace(/^\d+\.\s*/, '')}</label>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${slot.required ? 'bg-jt-burgundy/10 text-jt-burgundy' : 'bg-jt-slate/10 text-jt-slate'}`}>{slot.required ? 'Bắt buộc' : 'Tùy chọn'}</span>
                          </div>
                          {currentPart ? (
                            <>
                              <p className="mt-1 truncate text-sm font-bold text-black">{currentPart.name}</p>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-jt-slate">{currentPart.brand} · {currentPart.shortSpec}</p>
                            </>
                          ) : <p className="mt-1 text-xs text-jt-slate">Chưa chọn linh kiện cho nhóm này</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:justify-end">
                        {currentPart && <span className="shrink-0 text-sm font-extrabold tabular-nums text-jt-burgundy">{formatVnd(currentPart.price)}</span>}
                        <select
                          id={`slot-${slot.id}`}
                          value={currentId}
                          onChange={(event) => handleSelectPart(slot.id, event.target.value)}
                          aria-label={`Chọn ${slot.label.replace(/^\d+\.\s*/, '')}`}
                          className="min-h-10 min-w-0 flex-1 rounded-xl border border-jt-slate/25 bg-jt-sand-tint px-3 text-xs font-semibold text-jt-navy outline-none transition focus:border-jt-burgundy focus:bg-white focus:ring-2 focus:ring-jt-burgundy/15 sm:max-w-[190px]"
                        >
                          <option value="">Chọn linh kiện</option>
                          {options.map((option) => <option key={option.id} value={option.id}>{option.name} — {formatVnd(option.price)}</option>)}
                        </select>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <aside id="build-summary" className="scroll-mt-28 lg:col-span-4">
            <div className="sticky top-24 space-y-4">
              <section aria-labelledby="summary-heading" className="overflow-hidden rounded-2xl bg-jt-navy text-jt-sand shadow-lg">
                <div className="flex items-center justify-between border-b border-jt-sand/15 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-jt-sand/65">Tóm tắt cấu hình</p>
                    <h2 id="summary-heading" className="mt-1 font-display text-lg font-extrabold">Ngân sách &amp; tương thích</h2>
                  </div>
                  <button type="button" onClick={handleReset} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-jt-sand/20 px-2.5 text-xs font-semibold text-jt-sand/80 transition-colors hover:bg-jt-sand/10 hover:text-jt-sand">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Làm mới
                  </button>
                </div>

                <div className="px-5 py-5 sm:px-6">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-jt-sand/70">Tạm tính · dữ liệu mẫu</p>
                      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight tabular-nums">{formatVnd(totalPrice)}</p>
                    </div>
                    <span className="mb-1 rounded-full bg-jt-sand/10 px-2.5 py-1 text-[11px] font-semibold text-jt-sand/80">{selectedCount} nhóm</span>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-jt-sand/75">Ngân sách mục tiêu</span>
                      <span className={`font-bold tabular-nums ${overBudget ? 'text-jt-terracotta' : 'text-jt-sand'}`}>{formatVnd(budgetTarget)}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-jt-sand/20" role="progressbar" aria-label="Mức sử dụng ngân sách" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(budgetProgress)}>
                      <div className={`h-full rounded-full transition-[width] duration-300 ${overBudget ? 'bg-jt-terracotta' : 'bg-jt-burgundy'}`} style={{ width: `${budgetProgress}%` }} />
                    </div>
                    <p className={`mt-2 text-xs font-semibold ${overBudget ? 'text-jt-terracotta' : 'text-jt-sand/75'}`}>
                      {overBudget ? 'Đã vượt ngân sách mục tiêu' : requiredMissing ? `Còn ${requiredMissing} nhóm bắt buộc chưa chọn` : 'Đang trong ngân sách mục tiêu'}
                    </p>
                  </div>

                  <div className="mt-5 rounded-xl border border-jt-sand/15 bg-jt-sand/5 p-3.5">
                    {compatibilityIssues.length === 0 ? (
                      <div className="flex items-start gap-2.5">
                        {requiredMissing === 0 ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jt-sand" aria-hidden="true" /> : <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-jt-sand/70" aria-hidden="true" />}
                        <div>
                          <p className="text-xs font-bold">{requiredMissing === 0 ? 'Chưa phát hiện xung đột cơ bản' : 'Chọn đủ linh kiện bắt buộc để kiểm tra'}</p>
                          <p className="mt-1 text-[11px] leading-5 text-jt-sand/70">Kiểm tra mẫu gồm socket, chuẩn RAM, công suất nguồn và chiều dài VGA.</p>
                        </div>
                      </div>
                    ) : compatibilityIssues.map((issue, index) => (
                      <div key={`${issue.title}-${index}`} role="alert" className={`flex items-start gap-2.5 ${index > 0 ? 'mt-3 border-t border-jt-sand/10 pt-3' : ''}`}>
                        <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${issue.level === 'error' ? 'text-jt-terracotta' : 'text-jt-sand'}`} aria-hidden="true" />
                        <div><p className="text-xs font-bold">{issue.title}</p><p className="mt-1 text-[11px] leading-5 text-jt-sand/75">{issue.detail}</p></div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 grid gap-2.5">
                    <button type="button" onClick={handleAddBuildToCart} disabled={totalPrice === 0} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-4 py-3 text-sm font-extrabold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-sand focus-visible:ring-offset-2 focus-visible:ring-offset-jt-navy disabled:cursor-not-allowed disabled:opacity-50">
                      <ShoppingCart className="h-4 w-4" aria-hidden="true" /> Thêm cấu hình vào giỏ
                    </button>
                    <button type="button" onClick={handleSaveBuild} disabled={totalPrice === 0} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-jt-sand/35 bg-transparent px-4 py-2.5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-sand/10 disabled:cursor-not-allowed disabled:opacity-50">
                      <Bookmark className="h-4 w-4" aria-hidden="true" /> Lưu cấu hình trên thiết bị
                    </button>
                  </div>
                  {savedMessage && <p role="status" className="mt-3 text-center text-xs font-semibold text-jt-sand/80">{savedMessage}</p>}
                </div>
              </section>

              {savedBuilds.length > 0 && (
                <section aria-labelledby="saved-builds-heading" className="rounded-2xl border border-jt-slate/15 bg-white p-4 sm:p-5">
                  <h3 id="saved-builds-heading" className="font-display text-sm font-extrabold text-jt-navy">Cấu hình đã lưu trên trình duyệt</h3>
                  <ul className="mt-3 space-y-2">
                    {savedBuilds.map((build) => (
                      <li key={build.id} className="flex items-start justify-between gap-3 rounded-xl bg-jt-sand-tint p-3 text-xs">
                        <div><p className="font-bold text-jt-navy">{build.name}</p><p className="mt-1 font-bold tabular-nums text-jt-burgundy">{formatVnd(build.total)}</p></div>
                        <button type="button" aria-label={`Xóa ${build.name}`} onClick={() => setSavedBuilds((previous) => previous.filter((item) => item.id !== build.id))} className="rounded-lg p-2 text-jt-slate transition-colors hover:bg-jt-burgundy/10 hover:text-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy">
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </aside>
        </div>

        {recommendedPcs.length > 0 && (
          <section aria-labelledby="recommended-builds-heading" className="mt-14 border-t border-jt-slate/20 pt-8 sm:mt-16 sm:pt-10">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-jt-burgundy">Tham khảo thêm</p>
                <h2 id="recommended-builds-heading" className="mt-1 font-display text-xl font-extrabold text-jt-navy sm:text-2xl">PC lắp sẵn từ danh mục JATech</h2>
                <p className="mt-1 text-sm text-jt-slate">Xem cấu hình có sẵn nếu bạn muốn so sánh trước khi tự chọn linh kiện.</p>
              </div>
              <Link to="/linh-kien-pc?category=pc-gaming" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-jt-navy transition-colors hover:text-jt-burgundy">
                Xem tất cả PC <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {recommendedPcs.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>
        )}

        <section id="huong-dan-build-pc" aria-labelledby="build-guide-heading" className="mt-14 border-t border-jt-slate/20 pt-8 sm:mt-16 sm:pt-10">
          <div className="max-w-4xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-jt-burgundy">Cẩm nang JATech</p>
            <h2 id="build-guide-heading" className="mt-2 font-display text-2xl font-extrabold leading-tight text-jt-navy sm:text-3xl">Chọn cấu hình đúng nhu cầu, kiểm tra tương thích trước khi chốt</h2>
            <p className="mt-4 text-base leading-7 text-jt-slate">
              Hãy dành ngân sách cho linh kiện ảnh hưởng nhiều nhất đến công việc chính, sau đó cân đối các phần còn lại để cấu hình đủ điện, đủ mát và còn đường nâng cấp.
            </p>

            <details className="group mt-4">
              <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-bold text-jt-burgundy hover:text-jt-navy [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Đọc hướng dẫn chi tiết</span>
                <span className="hidden group-open:inline">Thu gọn hướng dẫn</span>
                <ArrowRight className="h-4 w-4 rotate-90 transition-transform group-open:-rotate-90" aria-hidden="true" />
              </summary>
              <div className="pt-1">
            <section aria-labelledby="build-guide-needs" className="mt-8">
              <h3 id="build-guide-needs" className="font-display text-xl font-extrabold text-jt-navy">Ưu tiên linh kiện theo việc bạn làm</h3>
              <div className="mt-3 space-y-4 text-sm leading-7 text-jt-slate">
                <p><strong className="text-jt-navy">Gaming.</strong> Chọn VGA theo độ phân giải và FPS mong muốn, rồi ghép CPU đủ sức theo kịp. RAM 16GB đáp ứng nhiều cấu hình chơi game; 32GB phù hợp hơn với game nặng hoặc khi vừa chơi vừa livestream.</p>
                <p><strong className="text-jt-navy">Đồ họa và sáng tạo.</strong> Ưu tiên RAM cùng năng lực CPU/GPU theo phần mềm bạn dùng. Tác vụ render có thể phụ thuộc CPU hoặc card đồ họa, vì vậy nên kiểm tra yêu cầu của ứng dụng trước khi chọn linh kiện.</p>
                <p><strong className="text-jt-navy">Học tập và văn phòng.</strong> SSD giúp máy phản hồi nhanh. Bạn có thể không cần VGA rời nếu CPU có đồ họa tích hợp; hãy kiểm tra thông số đúng mã CPU trước khi quyết định.</p>
                <p><strong className="text-jt-navy">AI chạy trên máy.</strong> Dung lượng VRAM ảnh hưởng đến kích thước mô hình có thể chạy trên card. Hãy xác định phần mềm và mô hình dự định sử dụng trước khi chọn GPU.</p>
              </div>
            </section>

            <section aria-labelledby="build-guide-compatibility" className="mt-8 border-t border-jt-slate/15 pt-6">
              <h3 id="build-guide-compatibility" className="font-display text-xl font-extrabold text-jt-navy">Kiểm tra tương thích linh kiện</h3>
              <p className="mt-2 text-sm leading-7 text-jt-slate">Trước khi chốt cấu hình, hãy đối chiếu thông số trên trang sản phẩm và tài liệu của nhà sản xuất. CPU và mainboard cần cùng socket; đồng thời kiểm tra danh sách CPU được hỗ trợ và phiên bản BIOS cần thiết. RAM phải đúng chuẩn DDR4 hoặc DDR5 mà bo mạch hỗ trợ, vì hai chuẩn này không thể dùng thay thế cho nhau.</p>
              <p className="mt-3 text-sm leading-7 text-jt-slate">Tiếp theo, so kích thước mainboard với case, chiều dài card đồ họa với khoảng trống trong case, và chiều cao tản nhiệt hoặc kích thước radiator với giới hạn lắp đặt. Nếu dự định dùng nhiều SSD, kiểm tra số khe M.2 và cổng lưu trữ còn khả dụng trên mainboard.</p>
            </section>

            <section aria-labelledby="build-guide-power" className="mt-8 border-t border-jt-slate/15 pt-6">
              <h3 id="build-guide-power" className="font-display text-xl font-extrabold text-jt-navy">Nguồn, tản nhiệt và khả năng nâng cấp</h3>
              <div className="mt-2 space-y-3 text-sm leading-7 text-jt-slate">
                <p>Chọn nguồn đáp ứng mức công suất nhà sản xuất VGA khuyến nghị và có đúng đầu cấp điện cho card. Có thể chừa thêm công suất nếu dự định nâng cấp; không nên chỉ dựa vào nhãn hiệu suất để đánh giá chất lượng nguồn.</p>
                <p>Kiểm tra CPU có kèm tản hay không, rồi chọn giải pháp tản nhiệt phù hợp với CPU. Case cần đủ chỗ cho VGA, tản khí hoặc radiator, đồng thời có luồng gió vào và thoát khí hợp lý.</p>
                <p>Nếu muốn nâng cấp về sau, hãy cân nhắc khe M.2 còn trống, khoảng trống cho VGA dài hơn và công suất nguồn. Chọn dung lượng RAM theo nhu cầu hiện tại và khả năng hỗ trợ của mainboard.</p>
              </div>
            </section>

                <Link to="/linh-kien-pc?category=pc-gaming" className="mt-6 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-jt-burgundy transition-colors hover:text-jt-navy">
                  Xem PC lắp sẵn để tham khảo <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <div className="mt-10 border-t border-jt-slate/20 pt-6">
                  <h3 className="font-display text-xl font-extrabold text-jt-navy">Câu hỏi thường gặp khi tự Build PC</h3>
                  <div className="mt-2 divide-y divide-jt-slate/15">
              <details className="group py-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-jt-navy [&::-webkit-details-marker]:hidden"><span>Nên chia ngân sách Build PC như thế nào?</span><span aria-hidden="true" className="text-xl font-normal text-jt-burgundy transition-transform group-open:rotate-45">+</span></summary>
                <p className="max-w-4xl pb-2 pr-8 text-sm leading-6 text-jt-slate">Dành phần lớn ngân sách cho linh kiện quyết định hiệu năng trong tác vụ chính, thường là VGA với gaming; sau đó cân đối CPU, mainboard, RAM, SSD, nguồn, tản và case. Nếu cần giảm chi phí, xem xét dung lượng lưu trữ hoặc linh kiện dễ nâng cấp trước; không nên bỏ qua chất lượng và công suất nguồn phù hợp.</p>
              </details>
              <details className="group py-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-jt-navy [&::-webkit-details-marker]:hidden"><span>Nguồn bao nhiêu watt là đủ?</span><span aria-hidden="true" className="text-xl font-normal text-jt-burgundy transition-transform group-open:rotate-45">+</span></summary>
                <p className="max-w-4xl pb-2 pr-8 text-sm leading-6 text-jt-slate">Bắt đầu từ mức nguồn VGA khuyến nghị, sau đó xét thêm CPU và kế hoạch nâng cấp. Đồng thời kiểm tra đầu cáp cấp điện cần thiết theo thông số của card và nguồn.</p>
              </details>
              <details className="group py-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-jt-navy [&::-webkit-details-marker]:hidden"><span>Khi cần lắp ráp hoặc bảo hành thì xem ở đâu?</span><span aria-hidden="true" className="text-xl font-normal text-jt-burgundy transition-transform group-open:rotate-45">+</span></summary>
                <p className="max-w-4xl pb-2 pr-8 text-sm leading-6 text-jt-slate">Phạm vi lắp ráp, hỗ trợ kỹ thuật và bảo hành tùy theo sản phẩm cùng chính sách áp dụng. Xem <Link to="/bao-hanh" className="font-bold text-jt-burgundy underline underline-offset-2">thông tin bảo hành JATech</Link> hoặc <Link to="/dich-vu-tan-nha" className="font-bold text-jt-burgundy underline underline-offset-2">dịch vụ kỹ thuật tận nhà</Link> để biết chi tiết.</p>
              </details>
                  </div>
                </div>
              </div>
            </details>
          </div>
        </section>
      </main>

      <div className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-2xl border border-jt-sand/20 bg-jt-navy px-4 py-3 text-jt-sand shadow-xl lg:hidden">
        <div className="min-w-0"><p className="text-[10px] font-semibold text-jt-sand/70">Tạm tính · {selectedCount} nhóm</p><p className="truncate text-base font-extrabold tabular-nums">{formatVnd(totalPrice)}</p></div>
        <a href="#build-summary" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-jt-burgundy px-4 text-xs font-bold text-jt-sand">Xem cấu hình <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
      </div>
    </div>
  )
}
