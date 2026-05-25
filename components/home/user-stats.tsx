import Image from 'next/image';

export function UserStats() {
  return (
    <aside
      className="flex gap-6 items-center justify-start px-8 py-3 min-w-60"
      aria-label="Estadísticas de usuarios"
    >
      <div className="flex items-center gap-1.5">
        <Image src="/assets/online-red.svg" alt="" width={18} height={18} aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-[#F32613] text-sm font-bold leading-tight">543</span>
          <span className="text-white text-[10px] leading-tight">En línea</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Image src="/assets/user-red.svg" alt="" width={18} height={18} aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-[#F32613] text-sm font-bold leading-tight">12,458</span>
          <span className="text-white text-[10px] leading-tight">Usuarios</span>
        </div>
      </div>
    </aside>
  );
}
