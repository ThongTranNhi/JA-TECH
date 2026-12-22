import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  ShoppingCart,
  RotateCcw,
  Trash2,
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

interface SavedBuild {
  id: string
  name: string
  total: number
  partNames: string[]
}

const SAVED_BUILDS_KEY = 'jatech-saved-builds-v1'

export function BuildPcPage() {
  const { addItem } = useCart()
  const [selectedPurpose, setSelectedPurpose] = useState<'office-study' | 'gaming' | 'creator'>('gaming')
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
    const preset = BUILD_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setSelectedPurpose(preset.purpose)
    setSelectedIds(preset.parts)
    setSavedMessage('')
  }

  function handleSelectPart(slot: BuildSlotId, partId: string) {
    setSelectedIds((prev) => ({
      ...prev,
      [slot]: partId || undefined,
    }))
    setSavedMessage('')
  }

  function handleReset() {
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link to="/" className="hover:text-[#a52e45]">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-slate-800">Build PC (Demo)</span>
        </nav>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Công cụ Build PC theo nhu cầu &amp; ngân sách
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Chọn cấu hình gợi ý hoặc tự phối linh kiện. Giá và kiểm tra tương thích dưới đây là dữ liệu minh họa.
        </p>
      </div>

      {/* Step 1: Purpose & Budget Presets */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Chọn nhanh theo mục đích sử dụng
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Nhấp một gợi ý để điền sẵn linh kiện, sau đó bạn có thể tùy chỉnh từng món bên dưới.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="budget-select" className="text-xs font-semibold text-slate-700">
              Ngân sách mục tiêu:
            </label>
            <select
              id="budget-select"
              value={budgetTarget}
              onChange={(e) => setBudgetTarget(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#a52e45] focus:outline-none"
            >
              <option value={12000000}>~12 triệu (Mẫu)</option>
              <option value={25000000}>~25 triệu (Mẫu)</option>
              <option value={35000000}>~35 triệu (Mẫu)</option>
              <option value={50000000}>~50 triệu (Mẫu)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {BUILD_PRESETS.map((preset) => {
            const active = selectedPurpose === preset.purpose
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-[#a52e45] bg-[#ead8b1]/25'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-semibold text-[#a52e45]">{preset.budgetTier}</p>
                <p className="mt-1 font-display text-sm font-bold text-slate-900">
                  {preset.label}
                </p>
                <p className="mt-1 text-xs text-slate-600">{preset.description}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Main Builder + Summary */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Component Slots */}
        <div className="space-y-3 lg:col-span-8">
          {BUILD_SLOTS.map((slot) => {
            const options = BUILD_PARTS.filter((p) => p.slot === slot.id)
            const currentId = selectedIds[slot.id] ?? ''
            const currentPart = selectedParts[slot.id]

            return (
              <div
                key={slot.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`slot-${slot.id}`}
                      className="block font-display text-sm font-bold text-slate-900"
                    >
                      {slot.label}
                    </label>
                    {currentPart ? (
                      <p className="mt-0.5 text-xs text-slate-600">
                        {currentPart.brand} • {currentPart.shortSpec}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-400">Chưa chọn linh kiện</p>
                    )}
                  </div>

                  <div className="flex flex-col items-stretch gap-2 sm:w-80 sm:items-end">
                    <select
                      id={`slot-${slot.id}`}
                      value={currentId}
                      onChange={(e) => handleSelectPart(slot.id, e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-[#a52e45] focus:bg-white focus:outline-none"
                    >
                      <option value="">-- Chọn {slot.label.replace(/^\d+\.\s*/, '')} --</option>
                      {options.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {formatVnd(opt.price)}
                        </option>
                      ))}
                    </select>
                    {currentPart && (
                      <span className="text-sm font-bold text-[#2b5278] tabular-nums">
                        {formatVnd(currentPart.price)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Sticky Summary & Compatibility */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tổng cấu hình (Mẫu)
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Làm mới
                </button>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-600">Tổng giá tạm tính (Dữ liệu mẫu)</p>
                <p className="mt-1 text-2xl font-extrabold text-[#a52e45] tabular-nums">
                  {formatVnd(totalPrice)}
                </p>
                <p
                  className={`mt-1 text-xs font-medium ${
                    overBudget ? 'text-[#bf5c45]' : 'text-[#61787b]'
                  }`}
                >
                  {overBudget
                    ? `Vượt ngân sách mục tiêu (${formatVnd(budgetTarget)})`
                    : `Trong ngân sách mục tiêu (${formatVnd(budgetTarget)})`}
                </p>
              </div>

              {/* Compatibility Status */}
              <div className="mt-4 space-y-2">
                {compatibilityIssues.length === 0 ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#61787b]/40 bg-[#ead8b1]/25 p-3.5 text-xs text-[#2b5278]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#61787b]" aria-hidden="true" />
                    <div>
                      <p className="font-bold">Tương thích cơ bản ổn định (Minh họa)</p>
                      <p className="mt-0.5">
                        Socket, chuẩn RAM, nguồn và kích thước VGA hiện khớp nhau.
                      </p>
                    </div>
                  </div>
                ) : (
                  compatibilityIssues.map((issue, idx) => (
                    <div
                      key={idx}
                      role="alert"
                      className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                        issue.level === 'error'
                          ? 'border-[#a52e45]/40 bg-[#a52e45]/10 text-[#a52e45]'
                          : 'border-[#bf5c45]/40 bg-[#ead8b1]/35 text-[#2b5278]'
                      }`}
                    >
                      <AlertTriangle
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          issue.level === 'error' ? 'text-[#a52e45]' : 'text-[#bf5c45]'
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-bold">{issue.title}</p>
                        <p className="mt-0.5 leading-relaxed">{issue.detail}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Actions */}
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleAddBuildToCart}
                  disabled={totalPrice === 0}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#a52e45] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8c2438] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  Thêm cấu hình vào giỏ
                </button>
                <button
                  type="button"
                  onClick={handleSaveBuild}
                  disabled={totalPrice === 0}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  Lưu cấu hình (Demo)
                </button>
              </div>

              {savedMessage && (
                <p className="mt-2.5 text-center text-xs font-medium text-[#61787b]">
                  {savedMessage}
                </p>
              )}
            </div>

            {/* Saved Builds */}
            {savedBuilds.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Cấu hình đã lưu (Trình duyệt)
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {savedBuilds.map((b) => (
                    <li
                      key={b.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{b.name}</p>
                        <p className="mt-0.5 font-semibold text-[#a52e45] tabular-nums">
                          {formatVnd(b.total)}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Xóa cấu hình đã lưu"
                        onClick={() =>
                          setSavedBuilds((prev) => prev.filter((item) => item.id !== b.id))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
