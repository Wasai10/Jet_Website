import { motion } from "framer-motion";
import { Layers, Pencil, Trash2 } from "lucide-react";
import type { Department } from "@/api/department.service";

interface Props {
  departments: Department[];
  onEdit: (dept: Department) => void;
  onDelete: (dept: Department) => void;
}

export default function DepartmentGrid({ departments, onEdit, onDelete }: Props) {
  if (departments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center mb-4">
          <Layers className="w-6 h-6 text-muted-foreground/40" />
        </div>
        <p className="text-muted-foreground font-medium">No partnerships yet</p>
        <p className="text-muted-foreground/50 text-sm mt-1">Add your first partnership to get started</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
      {departments.map((dept, i) => (
        <motion.div
          key={dept.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="relative rounded-2xl overflow-hidden border border-border bg-card group flex flex-col hover:border-primary/40 transition-colors"
        >
          {/* Logo stage */}
          <div className="relative h-40 w-full bg-white border-b border-border flex items-center justify-center p-5">
            {dept.backgroundImage ? (
              <img
                src={dept.backgroundImage}
                alt={dept.name}
                className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Layers className="w-6 h-6 text-primary/60" />
              </div>
            )}

            {/* Action buttons — top right */}
            <div className="absolute top-3 right-3 flex gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onEdit(dept)}
                title="Edit partnership"
                className="w-8 h-8 rounded-lg bg-slate-900/75 hover:bg-primary text-white flex items-center justify-center transition-all duration-200 cursor-pointer backdrop-blur-sm"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onDelete(dept)}
                title="Delete partnership"
                className="w-8 h-8 rounded-lg bg-slate-900/75 hover:bg-red-500 text-white flex items-center justify-center transition-all duration-200 cursor-pointer backdrop-blur-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Info */}
          <div className="p-4 flex-1 flex flex-col justify-between gap-2">
            <div>
              <p className="text-foreground font-bold text-base leading-snug">{dept.name}</p>
              {dept.description && (
                <p className="text-muted-foreground text-xs mt-1.5 line-clamp-2 leading-relaxed">
                  {dept.description}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
