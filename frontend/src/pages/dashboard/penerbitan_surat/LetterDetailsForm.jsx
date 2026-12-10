// Menampilkan tanggal dan bidang data surat yang sedang disunting.
export default function LetterDetailsForm({ isInspectionAtLimit, isEditing, currentType, date, setDate, fields, data, errors, updateValue, Field, inputClass }) {
	return (
		<>
			{(!isInspectionAtLimit || isEditing) && (
				<section className="rounded-xl border border-slate-100 p-4 sm:p-5">
					<div className="mb-5">
						<h3 className="font-bold text-[#163B5B] text-lg">{isEditing ? 'Edit' : ''} Informasi {currentType.label}</h3>
						<p className="mt-1 text-xs text-amber-700">Beberapa input terisi otomatis, dapat diubah sebelum menerbitkan atau setelah diterbitkan.</p>
					</div>
					<div className="grid gap-4 sm:grid-cols-2">
						<label className="block">
							<span className="mb-1.5 block text-sm font-semibold text-[#163B5B]">Tanggal Surat<span className="text-rose-600"> *</span></span>
							<input
								required
								type="date"
								value={date}
								onChange={(event) => setDate(event.target.value)}
								className={inputClass}
							/>
						</label>
						{fields.map((field) => (
							<div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
								<Field
									field={field}
									value={data[field.name]}
									error={errors[`data_surat.${field.name}`]}
									onChange={updateValue}
								/>
							</div>
						))}
					</div>
				</section>
			)}
		</>
	);
}