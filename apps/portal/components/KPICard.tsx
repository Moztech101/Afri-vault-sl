interface KPICardProps {
  title: string;
  value: string | number;
  color: string;
}

export default function KPICard({ title, value, color }: KPICardProps) {
  return (
    <div className={`${color} rounded-xl p-5 text-white shadow-lg`}>
      <p className="text-sm opacity-90">{title}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
}
