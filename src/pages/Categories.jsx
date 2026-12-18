import { useState } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import * as storage from '../services/storageService'

export default function Categories({ categories, options, refresh }) {
  const [categoryForm, setCategoryForm] = useState(null)
  const [optionCategory, setOptionCategory] = useState('')
  const [optionName, setOptionName] = useState('')

  const editCategory = (category) => setCategoryForm(category || { name: '', icon: 'folder', color: '#6366F1' })
  const saveCategory = async (event) => {
    event.preventDefault()
    await storage.saveCategory(categoryForm)
    setCategoryForm(null); await refresh()
  }
  const deleteCategory = async (category) => {
    if (category.is_default) return
    if (!window.confirm(`Delete ${category.name}?`)) return
    await storage.deleteCategory(category.id); await refresh()
  }
  const addOption = async (event) => {
    event.preventDefault()
    if (!optionCategory || !optionName.trim()) return
    await storage.saveOption({ category_id: optionCategory, name: optionName.trim() })
    setOptionName(''); await refresh()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 dark:border-slate-800"><h2 className="font-bold">Categories</h2><button className="btn-primary px-3" onClick={() => editCategory()}><Plus size={16}/> Add</button></div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map(category => (
            <div key={category.id} className="flex items-center gap-3 px-4 py-4">
              <div className="h-10 w-10 rounded-xl" style={{ background: `${category.color}20` }}><div className="h-full rounded-xl border-4" style={{ borderColor: category.color }} /></div>
              <div className="flex-1"><p className="font-semibold">{category.name}</p><p className="text-xs text-slate-500">{options.filter(o => o.category_id === category.id).length} options</p></div>
              {!category.is_default && <><button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => editCategory(category)}><Pencil size={16}/></button><button className="rounded-lg p-2 text-rose-500 hover:bg-rose-50" onClick={() => deleteCategory(category)}><Trash2 size={16}/></button></>}
            </div>
          ))}
        </div>
      </section>
      <section className="card h-fit p-4">
        <h2 className="mb-4 font-bold">Add sub-option</h2>
        <form onSubmit={addOption} className="space-y-3">
          <div><label className="label">Category</label><select className="input" value={optionCategory} onChange={e => setOptionCategory(e.target.value)}><option value="">Select category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Provider / option name</label><input className="input" value={optionName} onChange={e => setOptionName(e.target.value)} placeholder="e.g. Proton VPN"/></div>
          <button className="btn-primary w-full" type="submit"><Plus size={16}/> Add option</button>
        </form>
        {optionCategory && (
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2 text-xs font-bold uppercase text-slate-500">Existing options</p>
            <div className="space-y-2">
              {options.filter(o => o.category_id === optionCategory).map(option => (
                <div key={option.id} className="flex items-center rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800">
                  <span className="flex-1 text-sm">{option.name}</span>
                  {!option.is_default && (
                    <>
                      <button type="button" className="rounded p-1.5 text-slate-500" title="Edit option"
                        onClick={async () => {
                          const name = window.prompt('Option name', option.name)
                          if (name?.trim()) {
                            await storage.saveOption({ ...option, name: name.trim() })
                            await refresh()
                          }
                        }}>
                        <Pencil size={15}/>
                      </button>
                      <button type="button" className="rounded p-1.5 text-rose-500" title="Delete option"
                        onClick={async () => { if (window.confirm(`Delete ${option.name}?`)) { await storage.deleteOption(option.id); await refresh() } }}>
                        <Trash2 size={15}/>
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {categoryForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={saveCategory} className="w-full max-w-sm rounded-2xl bg-white p-5 dark:bg-slate-900">
            <h2 className="mb-4 text-lg font-bold">{categoryForm.id ? 'Edit category' : 'New category'}</h2>
            <div className="space-y-3"><div><label className="label">Name</label><input required className="input" value={categoryForm.name} onChange={e => setCategoryForm({...categoryForm,name:e.target.value})}/></div><div><label className="label">Color</label><input type="color" className="h-11 w-full rounded-xl" value={categoryForm.color} onChange={e => setCategoryForm({...categoryForm,color:e.target.value})}/></div></div>
            <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setCategoryForm(null)}>Cancel</button><button className="btn-primary" type="submit">Save</button></div>
          </form>
        </div>
      )}
    </div>
  )
}
