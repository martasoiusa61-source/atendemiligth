import { useEffect, useState } from 'react'
import {
  Loader2,
  LogOut,
  KeyRound,
  CreditCard,
  Eye,
  CheckCircle2,
  XCircle,
  Trash2,
  Save,
  Globe,
  Lock,
} from 'lucide-react'
import { supabase, type PixPayment, type SiteVisit } from '../lib/supabase'

type Tab = 'settings' | 'payments' | 'visits'

function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR')
}

export default function AdminPage() {
  const [session, setSession] = useState<boolean | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  const [tab, setTab] = useState<Tab>('settings')
  const [pixKey, setPixKey] = useState('')
  const [payeeName, setPayeeName] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsSaved, setSettingsSaved] = useState(false)

  const [payments, setPayments] = useState<PixPayment[]>([])
  const [visits, setVisits] = useState<SiteVisit[]>([])
  const [loadingData, setLoadingData] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(Boolean(data.session))
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(Boolean(sess))
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    async function load() {
      setLoadingData(true)
      const [settingsRes, paymentsRes, visitsRes] = await Promise.all([
        supabase.from('pix_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('pix_payments').select('*').order('created_at', { ascending: false }),
        supabase.from('site_visits').select('*').order('created_at', { ascending: false }),
      ])
      if (settingsRes.data) {
        setPixKey(settingsRes.data.pix_key)
        setPayeeName(settingsRes.data.payee_name)
      }
      if (paymentsRes.data) setPayments(paymentsRes.data)
      if (visitsRes.data) setVisits(visitsRes.data)
      setLoadingData(false)
    }
    load()
  }, [session])

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setAuthLoading(false)
    if (error) setAuthError(error.message)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setSession(false)
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    setSettingsSaved(false)
    await supabase
      .from('pix_settings')
      .update({ pix_key: pixKey.trim(), payee_name: payeeName.trim(), updated_at: new Date().toISOString() })
      .eq('id', 1)
    setSavingSettings(false)
    setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2000)
  }

  const toggleConfirmed = async (payment: PixPayment) => {
    const next = !payment.confirmed
    setPayments((prev) => prev.map((p) => (p.id === payment.id ? { ...p, confirmed: next } : p)))
    await supabase.from('pix_payments').update({ confirmed: next }).eq('id', payment.id)
  }

  const deletePayment = async (id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id))
    await supabase.from('pix_payments').delete().eq('id', id)
  }

  if (session === null) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm w-full max-w-sm p-8">
          <div className="flex items-center gap-2 mb-6">
            <Lock className="w-6 h-6 text-primary-600" />
            <h1 className="text-xl font-bold">Painel Administrativo</h1>
          </div>
          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="voce@exemplo.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            {authError && <p className="text-sm text-red-600 font-medium">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-primary-600 text-white font-bold py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {authLoading && <Loader2 className="w-5 h-5 animate-spin" />}
              {isSignUp ? 'Criar conta de administrador' : 'Entrar'}
            </button>
          </form>
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full mt-4 text-sm text-primary-600 hover:underline"
          >
            {isSignUp
              ? 'Já tenho conta — fazer login'
              : 'Primeiro acesso? Criar conta de administrador'}
          </button>
        </div>
      </div>
    )
  }

  const confirmedCount = payments.filter((p) => p.confirmed).length
  const confirmedTotal = payments
    .filter((p) => p.confirmed)
    .reduce((sum, p) => sum + p.amount_cents, 0)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-primary-800 text-white">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold">Painel Administrativo</h1>
          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 text-sm bg-primary-700 hover:bg-primary-600 px-3 py-2 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6 border-b border-slate-200">
          {(
            [
              { id: 'settings', label: 'Chave Pix', icon: KeyRound },
              { id: 'payments', label: `Pagamentos (${payments.length})`, icon: CreditCard },
              { id: 'visits', label: `Acessos (${visits.length})`, icon: Eye },
            ] as { id: Tab; label: string; icon: typeof KeyRound }[]
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition -mb-px inline-flex items-center gap-2 ${
                tab === id
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {loadingData ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          </div>
        ) : tab === 'settings' ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-lg space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Chave Pix (copia e cola)
              </label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 break-all"
                placeholder="Cole sua chave Pix aqui"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Nome do recebedor (exibido na página)
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Ex.: Minha Loja LTDA"
              />
            </div>
            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="inline-flex items-center gap-2 bg-primary-600 text-white font-bold px-5 py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-60"
            >
              {savingSettings ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {settingsSaved ? 'Salvo!' : 'Salvar'}
            </button>
          </div>
        ) : tab === 'payments' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 max-w-md">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <span className="text-xs text-slate-500 uppercase font-bold block">Confirmados</span>
                <span className="text-2xl font-bold text-green-700">{confirmedCount}</span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <span className="text-xs text-slate-500 uppercase font-bold block">Total recebido</span>
                <span className="text-2xl font-bold text-green-700">{formatBRL(confirmedTotal)}</span>
              </div>
            </div>
            {payments.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
                Nenhum pagamento registrado ainda.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                    <tr>
                      <th className="px-4 py-3 text-left">Pagador</th>
                      <th className="px-4 py-3 text-left">Referência</th>
                      <th className="px-4 py-3 text-left">Valor</th>
                      <th className="px-4 py-3 text-left">Data</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-medium">{p.payer_name}</td>
                        <td className="px-4 py-3 text-slate-500">{p.reference || '—'}</td>
                        <td className="px-4 py-3 font-semibold">{formatBRL(p.amount_cents)}</td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(p.created_at)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleConfirmed(p)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold transition ${
                              p.confirmed
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            }`}
                          >
                            {p.confirmed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            {p.confirmed ? 'Confirmado' : 'Pendente'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => deletePayment(p.id)}
                            className="text-slate-400 hover:text-red-600 transition"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-2 text-sm text-slate-500 max-w-md">
              <Globe className="w-4 h-4" />
              Visitantes da página pública de pagamento aparecem aqui.
            </div>
            {visits.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
                Nenhum acesso registrado ainda.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                    <tr>
                      <th className="px-4 py-3 text-left">Data</th>
                      <th className="px-4 py-3 text-left">IP</th>
                      <th className="px-4 py-3 text-left">Cidade</th>
                      <th className="px-4 py-3 text-left">Dispositivo</th>
                      <th className="px-4 py-3 text-left">Origem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visits.map((v) => (
                      <tr key={v.id}>
                        <td className="px-4 py-3 text-slate-500">{formatDate(v.created_at)}</td>
                        <td className="px-4 py-3 font-mono text-xs">{v.ip_address || '—'}</td>
                        <td className="px-4 py-3">{v.city || '—'}</td>
                        <td className="px-4 py-3">{v.device || '—'}</td>
                        <td className="px-4 py-3 text-slate-500">{v.referrer || 'Direto'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
