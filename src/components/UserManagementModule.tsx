import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Users, Shield, Wrench, Loader2, X } from "lucide-react";

interface ManagedUser {
  id: string;
  user_id: string;
  full_name: string;
  tecnico_nome: string | null;
  email: string | null;
  role: string;
  created_at: string;
}

const UserManagementModule = () => {
  const { session, isAdmin } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    tecnico_nome: "",
    role: "tecnico" as "admin" | "tecnico",
  });

  const callEdge = useCallback(async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("manage-users", {
      body,
    });
    if (error) throw error;
    return data;
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await callEdge({ action: "list" });
      setUsers(data.users || []);
    } catch {
      toast({ title: "Erro ao carregar usuários", variant: "destructive" });
    }
    setLoading(false);
  }, [callEdge, toast]);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, fetchUsers]);

  const resetForm = () => {
    setForm({ email: "", password: "", full_name: "", tecnico_nome: "", role: "tecnico" });
    setEditingUser(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        await callEdge({
          action: "update",
          user_id: editingUser.user_id,
          full_name: form.full_name,
          tecnico_nome: form.tecnico_nome,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        });
        toast({ title: "Usuário atualizado com sucesso" });
      } else {
        await callEdge({
          action: "create",
          email: form.email,
          password: form.password,
          full_name: form.full_name,
          tecnico_nome: form.tecnico_nome,
          role: form.role,
        });
        toast({ title: "Usuário criado com sucesso" });
      }
      resetForm();
      fetchUsers();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
    setSubmitting(false);
  };

  const handleEdit = (user: ManagedUser) => {
    setEditingUser(user);
    setForm({
      email: user.email || "",
      password: "",
      full_name: user.full_name,
      tecnico_nome: user.tecnico_nome || "",
      role: user.role as "admin" | "tecnico",
    });
    setShowForm(true);
  };

  const handleDelete = async (user: ManagedUser) => {
    if (!confirm(`Tem certeza que deseja excluir o usuário ${user.full_name}?`)) return;
    try {
      await callEdge({ action: "delete", user_id: user.user_id });
      toast({ title: "Usuário excluído" });
      fetchUsers();
    } catch (err: any) {
      toast({ title: "Erro ao excluir", description: err.message, variant: "destructive" });
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Apenas administradores podem acessar esta área.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-[28px] font-bold text-foreground mb-1">Gerenciamento de Usuários</h2>
          <p className="text-muted-foreground">Cadastre e gerencie os acessos dos técnicos ao sistema</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Novo Usuário
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{editingUser ? "Editar Usuário" : "Novo Usuário"}</CardTitle>
              <Button variant="ghost" size="icon" onClick={resetForm}><X className="h-4 w-4" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Nome Completo</label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Nome do colaborador"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Nome do Técnico (planilha)</label>
                <Input
                  value={form.tecnico_nome}
                  onChange={(e) => setForm({ ...form, tecnico_nome: e.target.value })}
                  placeholder="Exatamente como aparece na planilha"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Deve ser igual ao campo "Técnico" na planilha de O.S e Reincidência
                </p>
              </div>
              {!editingUser && (
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="email@exemplo.com"
                    required
                  />
                </div>
              )}
              <div>
                <label className="text-sm font-medium">
                  {editingUser ? "Nova Senha (deixe vazio para manter)" : "Senha"}
                </label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  required={!editingUser}
                  minLength={6}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Perfil de Acesso</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "tecnico" })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                >
                  <option value="tecnico">Técnico</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={submitting} className="w-full gap-2">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingUser ? "Salvar Alterações" : "Criar Usuário"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Users table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Users className="h-10 w-10 mb-3 opacity-50" />
              <p>Nenhum usuário cadastrado</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Técnico (planilha)</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead>Cadastrado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      {u.tecnico_nome ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          <Wrench className="h-3 w-3" /> {u.tecnico_nome}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        u.role === "admin"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {u.role === "admin" ? <Shield className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                        {u.role === "admin" ? "Admin" : "Técnico"}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(u.created_at).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(u)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(u)} title="Excluir" className="hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagementModule;
