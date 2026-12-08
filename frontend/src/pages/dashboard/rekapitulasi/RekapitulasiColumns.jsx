import Icon from '../../../components/common/Icon';

// Menyusun konfigurasi kolom dan aksi untuk tabel halaman ini.
const columns = () => [
    {
        accessorKey: 'idTiket',
        header: 'ID TIKET',
        cell: ({ row }) => (
            <span className="block max-w-16 leading-[1.35] font-bold text-[#26384c]">
                #{row.original.idTiket}
            </span>
        ),
    },
    {
        accessorKey: 'pelapor',
        header: 'PELAPOR',
        cell: ({ row }) => (
            <span className="block min-w-20 font-medium text-[#26384c]">
                {row.original.pelapor || '-'}
            </span>
        ),
    },
    {
        accessorKey: 'kategori',
        header: 'KATEGORI KASUS',
        cell: ({ row }) => (
            <span className="block min-w-24 font-medium text-[#26384c]">
                {row.original.kategori || '-'}
            </span>
        ),
    },
    {
        accessorKey: 'lokasi',
        header: 'LOKASI KEJADIAN (KAMPUS)',
        cell: ({ row }) => (
            <span className="flex min-w-28 items-start leading-[1.45] text-[#26384c]">
                <Icon name="geo-alt" className="mr-1 mt-0.5 shrink-0 text-[#91A2B5]" />
                {row.original.lokasi || '-'}
            </span>
        ),
    },
    {
        accessorKey: 'waktu',
        header: 'WAKTU LAPORAN',
        cell: ({ row }) => {
            const date = row.original.waktu ? new Date(row.original.waktu) : null;
            if (!date || Number.isNaN(date.getTime())) {
                return <span className="text-[12px] text-[#26384c]">-</span>;
            }

            const dateText = new Intl.DateTimeFormat('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }).format(date);
            const timeText = new Intl.DateTimeFormat('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: 'Asia/Jakarta',
            }).format(date);

            return (
                <span className="block min-w-20 text-[12px] leading-[1.45] text-[#26384c]">
                    {dateText}<br />{timeText} WIB
                </span>
            );
        },
    },
    {
        accessorKey: 'status',
        header: 'STATUS',
        cell: ({ row }) => {
            const status = row.original.status || '-';
            const statusStyle = {
                menunggu: 'bg-slate-100 text-slate-800',
                diverifikasi: 'bg-sky-100 text-sky-900',
                investigasi: 'bg-amber-100 text-amber-900',
                selesai: 'bg-emerald-100 text-emerald-900',
                ditolak: 'bg-rose-100 text-rose-900',
            }[status];
            const label = status === '-' ? '-' : status.charAt(0).toUpperCase() + status.slice(1);

            return (
                <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-semibold text-[12px] ${statusStyle}`}>
                    <span className="mr-1.5 mt-1 h-1.5 w-1.5 rounded-full bg-current" />
                    {label}
                </span>
            );
        },
    }
];

export default columns;