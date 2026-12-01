"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import {
  changePasswordFormSchema,
  createUserFormSchema,
  editUserFormSchema,
  type ChangePasswordFormValues,
  type CreateUserFormValues,
  type EditUserFormValues,
} from "@/schemas/admin.schema";
import {
  changeUserPasswordRequest,
  createUserRequest,
  deleteUserRequest,
  listGroupsRequest,
  listUsersRequest,
  updateUserRequest,
  type AdminUser,
} from "@/services/admin.service";
import { useAuthStore } from "@/stores/auth.store";

type StatusFilter = "active" | "all" | "inactive";

export function UsersManager() {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);

  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilter>("active");
  const [search, setSearch] = React.useState("");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AdminUser | null>(null);
  const [passwordUser, setPasswordUser] = React.useState<AdminUser | null>(
    null
  );
  const [deletingUser, setDeletingUser] = React.useState<AdminUser | null>(
    null
  );

  const [showCreatePassword, setShowCreatePassword] = React.useState(false);
  const [showNewPassword, setShowNewPassword] = React.useState(false);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", statusFilter, search],
    queryFn: () =>
      listUsersRequest({
        status: statusFilter,
        search: search.trim() || undefined,
      }),
  });

  const activeGroupsQuery = useQuery({
    queryKey: ["admin", "groups", "active-options"],
    queryFn: () => listGroupsRequest({ onlyActive: true }),
  });

  const availableGroups = activeGroupsQuery.data ?? [];

  // --- CREATE FORM ---
  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: {
      username: "",
      fullName: "",
      nidn: "",
      email: "",
      password: "",
      groupIds: [],
      primaryGroupId: null,
      isActive: true,
    },
  });

  const createGroupIds =
    useWatch({ control: createForm.control, name: "groupIds" }) ?? [];
  const createPrimaryGroupId = useWatch({
    control: createForm.control,
    name: "primaryGroupId",
  });

  // --- EDIT FORM ---
  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: {
      username: "",
      fullName: "",
      nidn: "",
      email: "",
      groupIds: [],
      primaryGroupId: null,
      isActive: true,
    },
  });

  const editGroupIds =
    useWatch({ control: editForm.control, name: "groupIds" }) ?? [];
  const editPrimaryGroupId = useWatch({
    control: editForm.control,
    name: "primaryGroupId",
  });

  // --- PASSWORD FORM ---
  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const openCreateModal = () => {
    const defaultGroupId = availableGroups[0]?.id;
    createForm.reset({
      username: "",
      fullName: "",
      nidn: "",
      email: "",
      password: "",
      groupIds: defaultGroupId ? [defaultGroupId] : [],
      primaryGroupId: defaultGroupId ?? null,
      isActive: true,
    });
    setShowCreatePassword(false);
    setCreateOpen(true);
  };

  const openEditModal = (user: AdminUser) => {
    const ids = user.groups.map((g) => g.id);
    const primary = user.groups.find((g) => g.isPrimary)?.id ?? ids[0] ?? null;
    editForm.reset({
      username: user.username,
      fullName: user.fullName,
      nidn: user.nidn ?? "",
      email: user.email ?? "",
      groupIds: ids,
      primaryGroupId: primary,
      isActive: user.isActive,
    });
    setEditingUser(user);
  };

  const openPasswordModal = (user: AdminUser) => {
    passwordForm.reset({
      newPassword: "",
      confirmPassword: "",
    });
    setShowNewPassword(false);
    setPasswordUser(user);
  };

  const toggleGroupSelection = (
    groupId: number,
    currentIds: number[],
    currentPrimary: number | null,
    setIds: (ids: number[]) => void,
    setPrimary: (id: number | null) => void
  ) => {
    const exists = currentIds.includes(groupId);
    const nextIds = exists
      ? currentIds.filter((id) => id !== groupId)
      : [...currentIds, groupId];

    setIds(nextIds);
    if (nextIds.length === 0) {
      setPrimary(null);
    } else if (!currentPrimary || !nextIds.includes(currentPrimary)) {
      setPrimary(nextIds[0]);
    }
  };

  const createMutation = useMutation({
    mutationFn: createUserRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      toast.success("Akun pengguna baru berhasil ditambahkan.");
      setCreateOpen(false);
    },
    onError: (err) => {
      toast.error("Gagal Menambahkan Akun", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: EditUserFormValues }) =>
      updateUserRequest(id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      toast.success("Data akun pengguna berhasil diperbarui.");
      setEditingUser(null);
    },
    onError: (err) => {
      toast.error("Gagal Memperbarui Akun", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: number;
      values: ChangePasswordFormValues;
    }) => changeUserPasswordRequest(id, values),
    onSuccess: () => {
      toast.success("Kata sandi akun berhasil diperbarui.");
      setPasswordUser(null);
    },
    onError: (err) => {
      toast.error("Gagal Mengubah Kata Sandi", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUserRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      toast.success("Akun pengguna berhasil dihapus.");
      setDeletingUser(null);
    },
    onError: (err) => {
      toast.error("Gagal Menghapus Akun", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const users = usersQuery.data ?? [];

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            User Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola akun pengguna aktif, penugasan groups/role, dan ubah kata
            sandi akun SIPATUH.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateModal}
          size="sm"
          className="h-10 px-4"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Akun</span>
        </Button>
      </div>

      {/* Main Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { value: "active", label: "Akun Aktif" },
                { value: "all", label: "Semua Akun" },
                { value: "inactive", label: "Nonaktif" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  statusFilter === tab.value
                    ? "bg-[#0B3B82] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, username, NIDN..."
              leftIcon={<Search className="h-4 w-4" />}
              className="h-9 text-xs"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-6 py-3.5">Pengguna</th>
                <th className="px-6 py-3.5">Username / NIDN</th>
                <th className="px-6 py-3.5">Groups</th>
                <th className="px-6 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usersQuery.isPending ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-slate-400"
                  >
                    Memuat daftar akun...
                  </td>
                </tr>
              ) : usersQuery.isError ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-red-600"
                  >
                    {getApiErrorMessage(
                      usersQuery.error,
                      "Gagal memuat daftar akun."
                    )}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    Tidak ada akun yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isSelf = currentUserId === user.id;
                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {user.fullName}
                          {isSelf ? (
                            <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B3B82]">
                              Anda
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {user.email ?? "-"}
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <p className="text-xs font-semibold text-slate-800">
                          {user.username}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          NIDN: {user.nidn ?? "-"}
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {user.groups.map((g) => (
                            <span
                              key={g.id}
                              title={`Route: ${g.defaultRoute}`}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                                g.isPrimary
                                  ? "bg-[#0B3B82] text-white"
                                  : "bg-blue-50 text-[#0B3B82]"
                              )}
                            >
                              <ShieldCheck
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {g.code}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span
                          className={
                            user.isActive
                              ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                              : "inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500"
                          }
                        >
                          {user.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            title="Edit Akun & Groups"
                            className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-[#0B3B82]/40 hover:bg-blue-50 hover:text-[#0B3B82]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openPasswordModal(user)}
                            title="Ubah Kata Sandi"
                            className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <KeyRound
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeletingUser(user)}
                            title={
                              isSelf
                                ? "Akun yang sedang login tidak dapat dihapus"
                                : "Hapus Akun"
                            }
                            className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL TAMBAH AKUN BARU */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun Pengguna Baru"
        description="Pilih groups yang tersedia dari menu Groups untuk menentukan role & route setelah login."
        maxWidthClassName="max-w-xl"
      >
        <form
          onSubmit={createForm.handleSubmit((values) =>
            createMutation.mutate(values)
          )}
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="create-fullname"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Nama Lengkap
              </label>
              <Input
                id="create-fullname"
                placeholder="Nama lengkap pengguna"
                hasError={Boolean(createForm.formState.errors.fullName)}
                {...createForm.register("fullName")}
              />
              {createForm.formState.errors.fullName ? (
                <p className="mt-1 text-xs text-red-600">
                  {createForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="create-username"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Username
              </label>
              <Input
                id="create-username"
                placeholder="Contoh: auditor02"
                hasError={Boolean(createForm.formState.errors.username)}
                {...createForm.register("username")}
              />
              {createForm.formState.errors.username ? (
                <p className="mt-1 text-xs text-red-600">
                  {createForm.formState.errors.username.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="create-nidn"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                NIDN (Opsional)
              </label>
              <Input
                id="create-nidn"
                placeholder="Nomor NIDN"
                hasError={Boolean(createForm.formState.errors.nidn)}
                {...createForm.register("nidn")}
              />
            </div>

            <div>
              <label
                htmlFor="create-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email (Opsional)
              </label>
              <Input
                id="create-email"
                type="email"
                placeholder="nama@stmik-time.ac.id"
                hasError={Boolean(createForm.formState.errors.email)}
                {...createForm.register("email")}
              />
              {createForm.formState.errors.email ? (
                <p className="mt-1 text-xs text-red-600">
                  {createForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="create-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Kata Sandi Awal
            </label>
            <Input
              id="create-password"
              type={showCreatePassword ? "text" : "password"}
              placeholder="Minimal 6 karakter"
              hasError={Boolean(createForm.formState.errors.password)}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowCreatePassword((p) => !p)}
                  aria-label="Toggle kata sandi"
                  className="cursor-pointer rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showCreatePassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              {...createForm.register("password")}
            />
            {createForm.formState.errors.password ? (
              <p className="mt-1 text-xs text-red-600">
                {createForm.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          {/* Pilihan Groups Dinamis */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Pilih Groups (dari menu Groups)
            </p>
            {availableGroups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                Belum ada group aktif. Tambahkan group terlebih dahulu di menu
                Groups.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {availableGroups.map((group) => {
                  const checked = createGroupIds.includes(group.id);
                  return (
                    <label
                      key={group.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors",
                        checked
                          ? "border-[#0B3B82] bg-blue-50/50"
                          : "border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleGroupSelection(
                            group.id,
                            createGroupIds,
                            createPrimaryGroupId,
                            (ids) =>
                              createForm.setValue("groupIds", ids, {
                                shouldValidate: true,
                              }),
                            (id) => createForm.setValue("primaryGroupId", id)
                          )
                        }
                        className="mt-0.5 h-4 w-4 accent-[#0B3B82]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          {group.name}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {group.code} • {group.defaultRoute}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
            {createForm.formState.errors.groupIds ? (
              <p className="mt-1 text-xs text-red-600">
                {createForm.formState.errors.groupIds.message}
              </p>
            ) : null}
          </div>

          {createGroupIds.length > 1 ? (
            <div>
              <label
                htmlFor="create-primary-group"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Group Utama (Penentu Route Halaman Utama)
              </label>
              <select
                id="create-primary-group"
                value={createPrimaryGroupId ?? createGroupIds[0]}
                onChange={(e) =>
                  createForm.setValue("primaryGroupId", Number(e.target.value))
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#0B3B82] focus:outline-none"
              >
                {availableGroups
                  .filter((g) => createGroupIds.includes(g.id))
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.defaultRoute})
                    </option>
                  ))}
              </select>
            </div>
          ) : null}

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 accent-[#0B3B82]"
              {...createForm.register("isActive")}
            />
            <span>Akun Aktif</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreateOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Akun</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL EDIT AKUN & GROUPS */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit Akun Pengguna"
        description={`Perbarui informasi profil, status, dan penugasan groups untuk ${editingUser?.username ?? ""}.`}
        maxWidthClassName="max-w-xl"
      >
        <form
          onSubmit={editForm.handleSubmit((values) => {
            if (editingUser) {
              updateMutation.mutate({ id: editingUser.id, values });
            }
          })}
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-fullname"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Nama Lengkap
              </label>
              <Input
                id="edit-fullname"
                hasError={Boolean(editForm.formState.errors.fullName)}
                {...editForm.register("fullName")}
              />
              {editForm.formState.errors.fullName ? (
                <p className="mt-1 text-xs text-red-600">
                  {editForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-username"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Username
              </label>
              <Input
                id="edit-username"
                hasError={Boolean(editForm.formState.errors.username)}
                {...editForm.register("username")}
              />
              {editForm.formState.errors.username ? (
                <p className="mt-1 text-xs text-red-600">
                  {editForm.formState.errors.username.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-nidn"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                NIDN (Opsional)
              </label>
              <Input id="edit-nidn" {...editForm.register("nidn")} />
            </div>

            <div>
              <label
                htmlFor="edit-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email (Opsional)
              </label>
              <Input
                id="edit-email"
                type="email"
                hasError={Boolean(editForm.formState.errors.email)}
                {...editForm.register("email")}
              />
              {editForm.formState.errors.email ? (
                <p className="mt-1 text-xs text-red-600">
                  {editForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Penugasan Groups
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availableGroups.map((group) => {
                const checked = editGroupIds.includes(group.id);
                return (
                  <label
                    key={group.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors",
                      checked
                        ? "border-[#0B3B82] bg-blue-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleGroupSelection(
                          group.id,
                          editGroupIds,
                          editPrimaryGroupId,
                          (ids) =>
                            editForm.setValue("groupIds", ids, {
                              shouldValidate: true,
                            }),
                          (id) => editForm.setValue("primaryGroupId", id)
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-[#0B3B82]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        {group.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {group.code} • {group.defaultRoute}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            {editForm.formState.errors.groupIds ? (
              <p className="mt-1 text-xs text-red-600">
                {editForm.formState.errors.groupIds.message}
              </p>
            ) : null}
          </div>

          {editGroupIds.length > 1 ? (
            <div>
              <label
                htmlFor="edit-primary-group"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Group Utama (Penentu Route Halaman Utama)
              </label>
              <select
                id="edit-primary-group"
                value={editPrimaryGroupId ?? editGroupIds[0]}
                onChange={(e) =>
                  editForm.setValue("primaryGroupId", Number(e.target.value))
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#0B3B82] focus:outline-none"
              >
                {availableGroups
                  .filter((g) => editGroupIds.includes(g.id))
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.defaultRoute})
                    </option>
                  ))}
              </select>
            </div>
          ) : null}

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={editingUser?.id === currentUserId}
              className="h-4 w-4 rounded border-slate-300 accent-[#0B3B82]"
              {...editForm.register("isActive")}
            />
            <span>Akun Aktif</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingUser(null)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL UBAH PASSWORD */}
      <Modal
        open={Boolean(passwordUser)}
        onClose={() => setPasswordUser(null)}
        title="Ubah Kata Sandi Akun"
        description={`Tetapkan kata sandi baru untuk akun ${passwordUser?.fullName ?? ""} (${passwordUser?.username ?? ""}).`}
        maxWidthClassName="max-w-md"
      >
        <form
          onSubmit={passwordForm.handleSubmit((values) => {
            if (passwordUser) {
              passwordMutation.mutate({ id: passwordUser.id, values });
            }
          })}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Kata Sandi Baru
            </label>
            <Input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              placeholder="Minimal 6 karakter"
              hasError={Boolean(passwordForm.formState.errors.newPassword)}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label="Toggle kata sandi baru"
                  className="cursor-pointer rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              {...passwordForm.register("newPassword")}
            />
            {passwordForm.formState.errors.newPassword ? (
              <p className="mt-1 text-xs text-red-600">
                {passwordForm.formState.errors.newPassword.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <Input
              id="confirm-password"
              type={showNewPassword ? "text" : "password"}
              placeholder="Ulangi kata sandi baru"
              hasError={Boolean(passwordForm.formState.errors.confirmPassword)}
              {...passwordForm.register("confirmPassword")}
            />
            {passwordForm.formState.errors.confirmPassword ? (
              <p className="mt-1 text-xs text-red-600">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPasswordUser(null)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={passwordMutation.isPending}
            >
              {passwordMutation.isPending ? "Memperbarui..." : "Ubah Kata Sandi"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL KONFIRMASI HAPUS AKUN */}
      <Modal
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        title="Hapus Akun Pengguna"
        description="Akun dan relasi groups-nya akan dihapus secara permanen."
        maxWidthClassName="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus akun{" "}
          <span className="font-semibold text-slate-900">
            {deletingUser?.fullName} ({deletingUser?.username})
          </span>
          ?
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingUser(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingUser) deleteMutation.mutate(deletingUser.id);
            }}
            className="bg-red-600 hover:bg-red-700"
          >
            {deleteMutation.isPending ? "Menghapus..." : "Ya, Hapus Akun"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
