import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, CheckCircle2, Copy, Loader2, LockKeyhole, QrCode, ShieldCheck } from 'lucide-react'
import QRCode from 'qrcode'
import { supabase, type PixSettings } from '../lib/supabase'

const PAYMENT_AMOUNT_CENTS = 5499

type Step = 'landing' | 'checkout'

function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function detectDevice(): string {
  const ua = navigator.userAgent
  if (/tablet|ipad/i.test(ua)) return 'Tablet'
  if (/mobile|android|iphone/i.test(ua)) return 'Celular'
  return 'Computador'
}

function detectReferrer(): string {
  if (!document.referrer) return 'Direto'
  try {
    return new URL(document.referrer).hostname
  } catch {
    return 'Desconhecido'
  }
}

function cleanMerchantText(value: string, maxLength: number, fallback: string): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, maxLength)
  return cleaned || fallback
}

function pixField(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`
}

function crc16(payload: string): string {
  let crc = 0xffff
  for (let index = 0; index < payload.length; index += 1) {
    crc ^= payload.charCodeAt(index) << 8
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function createPixPayload(settings: PixSettings): string {
  const merchantAccount = pixField('00', 'BR.GOV.BCB.PIX') + pixField('01', settings.pix_key.trim())
  const payload = [
    pixField('00', '01'),
    pixField('26', merchantAccount),
    pixField('52', '0000'),
    pixField('53', '986'),
    pixField('54', (PAYMENT_AMOUNT_CENTS / 100).toFixed(2)),
    pixField('58', 'BR'),
    pixField('59', cleanMerchantText(settings.payee_name, 25, 'RECEBEDOR')),
    pixField('60', 'BRASIL'),
    pixField('62', pixField('05', '***')),
  ].join('')
  return `${payload}6304${crc16(`${payload}6304`)} ` .trim()
}

export default function PayPage() {
  const [settings, setSettings] = useState<PixSettings | null>(null)
  const [step, setStep] = useState<Step>('landing')
  const [loading, setLoading] = useState(true)
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [pixPayload, setPixPayload] = useState('')
  const [copied, setCopied] = useState(false)
  const [payerName, setPayerName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const visitLogged = useRef(false)

  useEffect(() => {
    async function init() {
      const { data } = await supabase
        .from('pix_settings')
        .select('id, pix_key, payee_name, updated_at')
        .eq('id', 1)
        .maybeSingle()

      if (data) setSettings(data)

      if (!visitLogged.current) {
        visitLogged.current = true
        try {
          const response = await fetch('https://ipapi.co/json/')
          const geo = response.ok ? await response.json() : {}
          await supabase.from('site_visits').insert({
            ip_address: geo.ip ?? '',
            city: geo.city ?? '',
            device: detectDevice(),
            referrer: detectReferrer(),
          })
        } catch {
          await supabase.from('site_visits').insert({
            device: detectDevice(),
            referrer: detectReferrer(),
          })
        }
      }

      setLoading(false)
    }
    init()
  }, [])

  useEffect(() => {
    if (!settings?.pix_key) return
    const payload = createPixPayload(settings)
    setPixPayload(payload)
    QRCode.toDataURL(payload, {
      width: 260,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setQrCodeUrl)
  }, [settings])

  const handleCopy = async () => {
    if (!pixPayload) return
    await navigator.clipboard.writeText(pixPayload)
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError('')
    setSubmitting(true)
    const { error } = await supabase.from('pix_payments').insert({
      payer_name: payerName.trim() || 'Não informado',
      reference: 'Checkout Pix',
      amount_cents: PAYMENT_AMOUNT_CENTS,
      confirmed: false,
    })
    setSubmitting(false)

    if (error) {
      setFormError('Não foi possível registrar a confirmação. Tente novamente.')
      return
    }
    setSubmitted(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    )
  }

  const hasKey = Boolean(settings?.pix_key)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <span className="font-bold tracking-tight">Pagamento Pix</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500">
            <LockKeyhole className="w-4 h-4" />
            Checkout protegido
          </div>
        </div>
      </header>

      {step === 'landing' ? (
        <main className="max-w-6xl mx-auto px-5 py-16 sm:py-24">
          <div className="grid lg:grid-cols-[1.05fr_.95fr] gap-12 items-center">
            <section>
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 text-primary-700 px-3 py-1.5 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4" />
                Pagamento simples e transparente
              </span>
              <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-950">
                Finalize seu pagamento com Pix.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                Você será direcionado para um checkout seguro com valor fixo de{' '}
                <strong className="text-slate-900">{formatBRL(PAYMENT_AMOUNT_CENTS)}</strong>.
                Pague usando o QR Code ou copie o código Pix.
              </p>
              <button
                onClick={() => setStep('checkout')}
                className="mt-8 inline-flex items-center gap-3 rounded-xl bg-primary-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-primary-600/20 transition hover:bg-primary-700 hover:-translate-y-0.5"
              >
                Ir para o checkout
                <ArrowRight className="w-5 h-5" />
              </button>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Valor definido antes do pagamento</span>
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Pix copia e cola</span>
              </div>
            </section>

            <section className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-primary-100/60 blur-2xl" />
              <div className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/70">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Resumo</p>
                    <h2 className="mt-2 text-2xl font-bold">Pagamento Pix</h2>
                  </div>
                  <div className="rounded-2xl bg-primary-50 p-3 text-primary-600"><QrCode className="w-7 h-7" /></div>
                </div>
                <div className="mt-8 border-t border-slate-100 pt-6 flex items-end justify-between">
                  <span className="text-slate-500">Total</span>
                  <span className="text-3xl font-extrabold">{formatBRL(PAYMENT_AMOUNT_CENTS)}</span>
                </div>
                <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 leading-6">
                  Na próxima etapa, você verá todos os dados para concluir a transferência diretamente no aplicativo do seu banco.
                </div>
              </div>
            </section>
          </div>
        </main>
      ) : (
        <main className="max-w-5xl mx-auto px-5 py-10 sm:py-16">
          <button onClick={() => setStep('landing')} className="text-sm font-semibold text-primary-700 hover:text-primary-800 transition">
            Voltar para a apresentação
          </button>
          <div className="mt-6 grid lg:grid-cols-[.85fr_1.15fr] gap-8 items-start">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
              <p className="text-sm font-semibold text-primary-700">Checkout Pix</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Conclua o pagamento</h1>
              <p className="mt-3 text-slate-600 leading-7">Use o QR Code ou copie o código para pagar no seu banco.</p>
              <div className="mt-8 rounded-2xl bg-slate-950 text-white p-5">
                <p className="text-sm text-slate-400">Total a pagar</p>
                <p className="mt-1 text-4xl font-extrabold">{formatBRL(PAYMENT_AMOUNT_CENTS)}</p>
              </div>
              {settings?.payee_name && (
                <p className="mt-5 text-sm text-slate-500">Recebedor: <strong className="text-slate-800">{settings.payee_name}</strong></p>
              )}
              <div className="mt-7 flex items-center gap-3 text-sm text-slate-500">
                <LockKeyhole className="w-5 h-5 text-emerald-600" />
                Confira o valor e o recebedor no seu banco antes de confirmar.
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
              {!hasKey ? (
                <div className="py-10 text-center">
                  <QrCode className="w-12 h-12 text-slate-300 mx-auto" />
                  <h2 className="mt-4 font-bold text-lg">Pagamento indisponível</h2>
                  <p className="mt-2 text-sm text-slate-500">O recebedor ainda não configurou a chave Pix.</p>
                </div>
              ) : submitted ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                  <h2 className="mt-4 text-2xl font-bold">Confirmação enviada</h2>
                  <p className="mt-3 text-slate-600 leading-6">Seu registro foi enviado para conferência. Guarde o comprovante do seu banco.</p>
                </div>
              ) : (
                <>
                  <div className="text-center">
                    {qrCodeUrl && <img src={qrCodeUrl} alt="QR Code para pagamento Pix" className="w-64 h-64 mx-auto" />}
                    <p className="mt-3 text-sm text-slate-500">Aponte a câmera do aplicativo do seu banco para o QR Code.</p>
                  </div>
                  <div className="mt-7">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Pix copia e cola</label>
                    <div className="flex gap-2">
                      <code className="min-w-0 flex-1 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 break-all max-h-20 overflow-auto">{pixPayload}</code>
                      <button onClick={handleCopy} className="shrink-0 h-fit inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white hover:bg-primary-700 transition">
                        {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>
                  <form onSubmit={handleSubmit} className="mt-7 border-t border-slate-100 pt-6">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Nome para identificação (opcional)</label>
                    <input type="text" value={payerName} onChange={(event) => setPayerName(event.target.value)} className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:ring-2 focus:ring-primary-500" placeholder="Seu nome" />
                    {formError && <p className="mt-3 text-sm font-medium text-red-600">{formError}</p>}
                    <button type="submit" disabled={submitting} className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 font-bold text-white transition hover:bg-slate-800 disabled:opacity-60">
                      {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                      {submitting ? 'Enviando...' : 'Já fiz o Pix — registrar confirmação'}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        </main>
      )}

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        Pagamento via Pix · Confira sempre os dados no aplicativo do seu banco.
      </footer>
    </div>
  )
}
