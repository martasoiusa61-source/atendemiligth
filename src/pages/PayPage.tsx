import { useEffect, useState, useRef } from 'react'
import { Copy, CheckCircle2, Loader2, QrCode } from 'lucide-react'
import { supabase, type PixSettings } from '../lib/supabase'

function detectDevice(): string {
  const ua = navigator.userAgent
  if (/mobile|android|iphone|ipad/i.test(ua)) return 'Celular'
  if (/tablet|ipad/i.test(ua)) return 'Tablet'
  return 'Computador'
}

function detectReferrer(): string {
  const ref = document.referrer
  if (!ref) return 'Direto'
  try {
    return new URL(ref).hostname
  } catch {
    return 'Desconhecido'
  }
}

export default function PayPage() {
  const [settings, setSettings] = useState<PixSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const visitLogged = useRef(false)

  const [payerName, setPayerName] = useState('')
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    async function init() {
      const { data, error } = await supabase
        .from('pix_settings')
        .select('id, pix_key, payee_name, updated_at')
        .eq('id', 1)
        .maybeSingle()

      if (!error && data) {
        setSettings(data)
      }

      if (!visitLogged.current) {
        visitLogged.current = true
        try {
          const res = await fetch('https://ipapi.co/json/')
          if (res.ok) {
            const geo = await res.json()
            await supabase.from('site_visits').insert({
              ip_address: geo.ip ?? '',
              city: geo.city ?? '',
              device: detectDevice(),
              referrer: detectReferrer(),
            })
          } else {
            await supabase.from('site_visits').insert({
              device: detectDevice(),
              referrer: detectReferrer(),
            })
          }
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

  const handleCopy = async () => {
    if (!settings?.pix_key) return
    await navigator.clipboard.writeText(settings.pix_key)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    const parsedAmount = Math.round(parseFloat(amount.replace(',', '.')) * 100)
    if (!payerName.trim()) {
      setFormError('Informe seu nome.')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Informe um valor válido.')
      return
    }

    setSubmitting(true)
    const { error } = await supabase.from('pix_payments').insert({
      payer_name: payerName.trim(),
      reference: reference.trim(),
      amount_cents: parsedAmount,
      confirmed: false,
    })
    setSubmitting(false)

    if (error) {
      setFormError('Não foi possível registrar. Tente novamente.')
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
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-primary-800 text-white">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <QrCode className="w-7 h-7" />
            Pagamento via Pix
          </h1>
          {settings?.payee_name && (
            <p className="text-primary-100 text-sm mt-1">
              Recebedor: <span className="font-semibold">{settings.payee_name}</span>
            </p>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-10">
        {!hasKey ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
            <p className="text-slate-600">
              A chave Pix ainda não foi configurada pelo recebedor.
            </p>
          </div>
        ) : submitted ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto" />
            <h2 className="text-xl font-bold">Registro enviado!</h2>
            <p className="text-slate-600 text-sm">
              Agora faça a transferência Pix com a chave abaixo (se ainda não fez). O
              recebedor confirmará seu pagamento pelo painel.
            </p>
            <button
              onClick={handleCopy}
              className="mt-2 inline-flex items-center gap-2 bg-primary-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-primary-700 transition"
            >
              {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              {copied ? 'Copiado!' : 'Copiar chave Pix'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-bold text-lg mb-2">Chave Pix</h2>
              <p className="text-sm text-slate-500 mb-4">
                Copie a chave e pague no aplicativo do seu banco.
              </p>
              <div className="flex gap-2">
                <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm break-all">
                  {settings!.pix_key}
                </code>
                <button
                  onClick={handleCopy}
                  className="shrink-0 inline-flex items-center gap-2 bg-primary-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-primary-700 transition"
                >
                  {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-bold text-lg mb-1">Já paguei — registrar pagamento</h2>
              <p className="text-sm text-slate-500 mb-4">
                Preencha para que o recebedor confirme sua transferência.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Seu nome</label>
                  <input
                    type="text"
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Nome completo"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="0,00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Referência / descrição (opcional)
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Ex.: Pedido 123"
                  />
                </div>
                {formError && (
                  <p className="text-sm text-red-600 font-medium">{formError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  {submitting ? 'Enviando...' : 'Registrar pagamento'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="text-center py-8 text-slate-400 text-xs">
        {settings?.payee_name ? `© ${new Date().getFullYear()} ${settings.payee_name}` : ''}
      </footer>
    </div>
  )
}
