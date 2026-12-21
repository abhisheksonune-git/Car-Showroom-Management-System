import { useEffect, useState, FormEvent } from 'react';
import { Plus, Search, CreditCard as Edit2, Trash2, X, ShoppingCart, Car, Users, DollarSign } from 'lucide-react';
import { supabase, Sale, Car as CarType, Customer } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type SaleRow = Sale & { cars: CarType; customers: Customer };

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Financing', 'Cheque'];

const empty = {
  car_id: '', customer_id: '', sale_price: 0, sale_date: new Date().toISOString().split('T')[0],
  payment_method: 'Cash', notes: '',
};

export default function SalesPage() {
  const { user } = useAuth();
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [cars, setCars] = useState<CarType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editSale, setEditSale] = useState<SaleRow | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    const [salesRes, carsRes, customersRes] = await Promise.all([
      supabase.from('sales').select('*, cars(*), customers(*)').order('created_at', { ascending: false }),
      supabase.from('cars').select('*').in('status', ['available', 'reserved']),
      supabase.from('customers').select('*').order('name'),
    ]);
    setSales((salesRes.data || []) as SaleRow[]);
    setCars(carsRes.data || []);
    setCustomers(customersRes.data || []);
    setLoading(false);
  }

  useEffect(() => { loadAll(); }, []);

  function openAdd() {
    setEditSale(null);
    setForm(empty);
    setError('');
    setModalOpen(true);
  }

  function openEdit(s: SaleRow) {
    setEditSale(s);
    setForm({
      car_id: s.car_id,
      customer_id: s.customer_id,
      sale_price: s.sale_price,
      sale_date: s.sale_date,
      payment_method: s.payment_method,
      notes: s.notes,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.car_id || !form.customer_id) { setError('Car and customer are required'); return; }
    setSaving(true);
    if (editSale) {
      const { error } = await supabase.from('sales').update({ ...form, salesperson_id: user?.id }).eq('id', editSale.id);
      if (error) { setError(error.message); setSaving(false); return; }
    } else {
      const { error } = await supabase.from('sales').insert({ ...form, salesperson_id: user?.id });
      if (error) { setError(error.message); setSaving(false); return; }
      // Mark car as sold
      await supabase.from('cars').update({ status: 'sold' }).eq('id', form.car_id);
    }
    setSaving(false);
    setModalOpen(false);
    loadAll();
  }

  async function handleDelete(id: string) {
    await supabase.from('sales').delete().eq('id', id);
    setDeleteId(null);
    loadAll();
  }

  function onCarSelect(carId: string) {
    const car = cars.find(c => c.id === carId);
    setForm(f => ({ ...f, car_id: carId, sale_price: car ? car.price : f.sale_price }));
  }

  const filtered = sales.filter(s => {
    const q = search.toLowerCase();
    return !q || `${s.cars?.make} ${s.cars?.model} ${s.customers?.name} ${s.payment_method}`.toLowerCase().includes(q);
  });

  const totalRev = filtered.reduce((s, sale) => s + (sale.sale_price || 0), 0);

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="p-4 lg:p-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Sales', value: sales.length, icon: ShoppingCart, cls: 'bg-blue-50 text-blue-600' },
          { label: 'Revenue', value: fmt(sales.reduce((s, x) => s + x.sale_price, 0)), icon: DollarSign, cls: 'bg-emerald-50 text-emerald-600' },
          { label: 'This Month', value: sales.filter(s => { const d = new Date(s.sale_date); const n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); }).length, icon: Car, cls: 'bg-amber-50 text-amber-600' },
          { label: 'Avg. Sale', value: sales.length ? fmt(sales.reduce((s, x) => s + x.sale_price, 0) / sales.length) : '$0', icon: Users, cls: 'bg-rose-50 text-rose-600' },
        ].map(({ label, value, icon: Icon, cls }) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-3 ${cls}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-xl font-bold text-slate-800">{value}</p>
            <p className="text-slate-500 text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Search + Add */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by car, customer, payment method..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          Record Sale
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {['#', 'Vehicle', 'Customer', 'Sale Date', 'Payment', 'Sale Price', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-slate-50">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    No sales found
                  </td>
                </tr>
              ) : (
                filtered.map((s, idx) => (
                  <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-xs font-mono">#{String(filtered.length - idx).padStart(3, '0')}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                          {s.cars?.image_url ? (
                            <img src={s.cars.image_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Car className="w-4 h-4 text-slate-300" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{s.cars?.year} {s.cars?.make} {s.cars?.model}</p>
                          <p className="text-xs text-slate-400 font-mono">{s.cars?.vin}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {s.customers?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-slate-700">{s.customers?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {new Date(s.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-lg font-medium">{s.payment_method}</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">{fmt(s.sale_price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 hover:bg-blue-50 text-slate-400 hover:text-blue-500 rounded-lg transition">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setDeleteId(s.id)} className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td colSpan={5} className="px-4 py-3 text-sm font-semibold text-slate-600">Total ({filtered.length} transactions)</td>
                  <td className="px-4 py-3 font-bold text-slate-800 text-base">{fmt(totalRev)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">{editSale ? 'Edit Sale' : 'Record New Sale'}</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Select Car</label>
                <select
                  value={form.car_id}
                  onChange={e => onCarSelect(e.target.value)}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-- Choose a car --</option>
                  {editSale && editSale.cars && (
                    <option value={editSale.car_id}>
                      {editSale.cars.year} {editSale.cars.make} {editSale.cars.model} (current)
                    </option>
                  )}
                  {cars.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.year} {c.make} {c.model} - {c.color} ({c.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Select Customer</label>
                <select
                  value={form.customer_id}
                  onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-- Choose a customer --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Sale Price ($)</label>
                  <input
                    type="number" min={0} value={form.sale_price}
                    onChange={e => setForm(f => ({ ...f, sale_price: Number(e.target.value) }))}
                    required
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Sale Date</label>
                  <input
                    type="date" value={form.sale_date}
                    onChange={e => setForm(f => ({ ...f, sale_date: e.target.value }))}
                    required
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Payment Method</label>
                <select
                  value={form.payment_method}
                  onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={3} placeholder="Optional notes..."
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl transition">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition">
                  {saving ? 'Saving...' : editSale ? 'Save Changes' : 'Record Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-slate-800 mb-2">Delete Sale Record?</h3>
            <p className="text-slate-500 text-sm mb-6">This will permanently delete this sale record.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl transition">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl transition">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
