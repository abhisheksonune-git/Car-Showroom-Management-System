import { useEffect, useState } from 'react';
import { Car, Users, ShoppingCart, DollarSign, TrendingUp, TrendingDown, Clock, CheckCircle } from 'lucide-react';
import { supabase, Car as CarType, Sale, Customer } from '../lib/supabase';

type Stats = {
  totalCars: number;
  availableCars: number;
  soldCars: number;
  reservedCars: number;
  totalCustomers: number;
  totalSales: number;
  totalRevenue: number;
  monthRevenue: number;
};

type RecentSale = Sale & { cars: CarType; customers: Customer };

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalCars: 0, availableCars: 0, soldCars: 0, reservedCars: 0,
    totalCustomers: 0, totalSales: 0, totalRevenue: 0, monthRevenue: 0,
  });
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  const [featuredCars, setFeaturedCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [carsRes, customersRes, salesRes, recentRes, featuredRes] = await Promise.all([
        supabase.from('cars').select('status'),
        supabase.from('customers').select('id', { count: 'exact' }),
        supabase.from('sales').select('sale_price, sale_date'),
        supabase.from('sales').select('*, cars(*), customers(*)').order('created_at', { ascending: false }).limit(5),
        supabase.from('cars').select('*').eq('status', 'available').limit(4),
      ]);

      const cars = carsRes.data || [];
      const available = cars.filter(c => c.status === 'available').length;
      const sold = cars.filter(c => c.status === 'sold').length;
      const reserved = cars.filter(c => c.status === 'reserved').length;

      const allSales = salesRes.data || [];
      const totalRev = allSales.reduce((s, sale) => s + (sale.sale_price || 0), 0);
      const now = new Date();
      const monthRev = allSales
        .filter(s => {
          const d = new Date(s.sale_date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((s, sale) => s + (sale.sale_price || 0), 0);

      setStats({
        totalCars: cars.length,
        availableCars: available,
        soldCars: sold,
        reservedCars: reserved,
        totalCustomers: customersRes.count || 0,
        totalSales: allSales.length,
        totalRevenue: totalRev,
        monthRevenue: monthRev,
      });
      setRecentSales((recentRes.data || []) as RecentSale[]);
      setFeaturedCars(featuredRes.data || []);
      setLoading(false);
    }
    load();
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  const statCards = [
    { label: 'Total Inventory', value: stats.totalCars, sub: `${stats.availableCars} available`, icon: Car, color: 'bg-blue-500', light: 'bg-blue-50 text-blue-600' },
    { label: 'Total Customers', value: stats.totalCustomers, sub: 'Registered clients', icon: Users, color: 'bg-emerald-500', light: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Sales', value: stats.totalSales, sub: `${stats.soldCars} cars sold`, icon: ShoppingCart, color: 'bg-amber-500', light: 'bg-amber-50 text-amber-600' },
    { label: 'Total Revenue', value: fmt(stats.totalRevenue), sub: `${fmt(stats.monthRevenue)} this month`, icon: DollarSign, color: 'bg-rose-500', light: 'bg-rose-50 text-rose-600' },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, color, light }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${light}`}>
                <Icon className="w-5 h-5" />
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{value}</p>
            <p className="text-slate-500 text-sm mt-0.5">{label}</p>
            <p className="text-xs text-slate-400 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Inventory status */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Inventory Status</h3>
          <div className="space-y-3">
            {[
              { label: 'Available', count: stats.availableCars, total: stats.totalCars, color: 'bg-emerald-400' },
              { label: 'Reserved', count: stats.reservedCars, total: stats.totalCars, color: 'bg-amber-400' },
              { label: 'Sold', count: stats.soldCars, total: stats.totalCars, color: 'bg-blue-400' },
            ].map(({ label, count, total, color }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-semibold text-slate-800">{count} / {total}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-700`}
                    style={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent sales */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Recent Sales</h3>
            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">Last 5</span>
          </div>
          {recentSales.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-400">
              <ShoppingCart className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-sm">No sales yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSales.map(sale => (
                <div key={sale.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition">
                  <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Car className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {sale.cars?.year} {sale.cars?.make} {sale.cars?.model}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{sale.customers?.name}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-slate-800">{fmt(sale.sale_price)}</p>
                    <p className="text-xs text-slate-400">{sale.sale_date}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Featured cars */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800">Featured Available Cars</h3>
          <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded-lg font-medium">In Stock</span>
        </div>
        {featuredCars.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-6">No cars available</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {featuredCars.map(car => (
              <div key={car.id} className="border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow group">
                <div className="h-36 bg-slate-100 overflow-hidden">
                  {car.image_url ? (
                    <img src={car.image_url} alt={car.model} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Car className="w-10 h-10 text-slate-300" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="font-semibold text-slate-800 text-sm">{car.year} {car.make} {car.model}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{car.color} · {car.transmission}</p>
                  <p className="text-blue-600 font-bold text-sm mt-2">{fmt(car.price)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status badges row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: CheckCircle, label: 'Available', count: stats.availableCars, cls: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
          { icon: Clock, label: 'Reserved', count: stats.reservedCars, cls: 'text-amber-600 bg-amber-50 border-amber-200' },
          { icon: TrendingDown, label: 'Sold', count: stats.soldCars, cls: 'text-blue-600 bg-blue-50 border-blue-200' },
        ].map(({ icon: Icon, label, count, cls }) => (
          <div key={label} className={`flex items-center gap-3 p-4 rounded-2xl border ${cls}`}>
            <Icon className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold leading-none">{count}</p>
              <p className="text-xs font-medium mt-0.5 opacity-70">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
