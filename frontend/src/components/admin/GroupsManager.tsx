"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getApiErrorMessage } from "@/lib/axios";
import { groupFormSchema, type GroupFormValues } from "@/schemas/admin.schema";
import {
  createGroupRequest,
  deleteGroupRequest,
  listGroupsRequest,
  updateGroupRequest,
  type AdminGroup,
} from "@/services/admin.service";

export function GroupsManager() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingGroup, setEditingGroup] = React.useState<AdminGroup | null>(
    null
  );
  const [deletingGroup, setDeletingGroup] = React.useState<AdminGroup | null>(
    null
  );

  const groupsQuery = useQuery({
    queryKey: ["admin", "groups", search],
    queryFn: () => listGroupsRequest({ search: search.trim() || undefined }),
  });

  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: {
      code: "",
      name: "",
      defaultRoute: "",
      description: "",
      isActive: true,
    },
  });

  const openCreateModal = () => {
    setEditingGroup(null);
    form.reset({
      code: "",
      name: "",
      defaultRoute: "/",
      description: "",
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (group: AdminGroup) => {
    setEditingGroup(group);
    form.reset({
      code: group.code,
      name: group.name,
      defaultRoute: group.defaultRoute,
      description: group.description ?? "",
      isActive: group.isActive,
    });
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: GroupFormValues) =>
      editingGroup
        ? updateGroupRequest(editingGroup.id, values)
        : createGroupRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success(
        editingGroup
          ? "Data group berhasil diperbarui."
          : "Group baru berhasil ditambahkan."
      );
      setFormOpen(false);
      setEditingGroup(null);
    },
    onError: (err) => {
      toast.error("Gagal Menyimpan Group", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteGroupRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Group berhasil dihapus.");
      setDeletingGroup(null);
    },
    onError: (err) => {
      toast.error("Gagal Menghapus Group", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const groups = groupsQuery.data ?? [];

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Groups
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar group/role JWT dan rute halaman tujuan setelah login.
          </p>
        </div>

        <Button type="button" onClick={openCreateModal} size="sm" className="h-10 px-4">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Group</span>
        </Button>
      </div>

      {/* Main Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="relative w-full sm:max-w-xs">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama, atau route..."
              leftIcon={<Search className="h-4 w-4" />}
              className="h-9 text-xs"
            />
          </div>
          <p className="text-xs font-medium text-slate-500">
            Total:{" "}
            <span className="font-semibold text-slate-800">{groups.length}</span>{" "}
            groups
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-6 py-3.5">Kode Group</th>
                <th className="px-6 py-3.5">Nama Group</th>
                <th className="px-6 py-3.5">Default Route</th>
                <th className="px-6 py-3.5 text-center">Jumlah Akun</th>
                <th className="px-6 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupsQuery.isPending ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    Memuat daftar groups...
                  </td>
                </tr>
              ) : groupsQuery.isError ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-red-600">
                    {getApiErrorMessage(groupsQuery.error, "Gagal memuat groups.")}
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    Belum ada data group yang cocok.
                  </td>
                </tr>
              ) : (
                groups.map((group) => {
                  const isCoreAdmin = group.code === "ADMIN_SPMI";
                  return (
                    <tr
                      key={group.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0B3B82]">
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          {group.code}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {group.name}
                        </p>
                        {group.description ? (
                          <p className="mt-0.5 max-w-xs truncate text-[11px] text-slate-500">
                            {group.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {group.defaultRoute}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          <Users className="h-3 w-3 text-slate-500" aria-hidden="true" />
                          {group.userCount}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span
                          className={
                            group.isActive
                              ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                              : "inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500"
                          }
                        >
                          {group.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(group)}
                            title="Edit Group"
                            className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-[#0B3B82]/40 hover:bg-blue-50 hover:text-[#0B3B82]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isCoreAdmin}
                            onClick={() => setDeletingGroup(group)}
                            title={
                              isCoreAdmin
                                ? "Group inti ADMIN_SPMI tidak dapat dihapus"
                                : "Hapus Group"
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

      {/* Modal Tambah / Edit Group */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingGroup ? "Edit Group" : "Tambah Group Baru"}
        description="Kode group akan dimasukkan ke dalam claim JWT groups saat pengguna login."
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="group-code"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Kode Group
            </label>
            <Input
              id="group-code"
              placeholder="Contoh: DEKAN atau KAPRODI"
              disabled={editingGroup?.code === "ADMIN_SPMI"}
              hasError={Boolean(form.formState.errors.code)}
              {...form.register("code", {
                onChange: (e) => {
                  e.target.value = e.target.value.toUpperCase();
                },
              })}
            />
            {form.formState.errors.code ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.code.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="group-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama Group
            </label>
            <Input
              id="group-name"
              placeholder="Contoh: Dekan Fakultas"
              hasError={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="group-route"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Default Route Setelah Login
            </label>
            <Input
              id="group-route"
              placeholder="Contoh: /audit/dekan/dashboard"
              hasError={Boolean(form.formState.errors.defaultRoute)}
              {...form.register("defaultRoute")}
            />
            {form.formState.errors.defaultRoute ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.defaultRoute.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="group-desc"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Deskripsi (Opsional)
            </label>
            <textarea
              id="group-desc"
              rows={2}
              placeholder="Ringkasan hak akses dan tugas group ini..."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B3B82] focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={editingGroup?.code === "ADMIN_SPMI"}
              className="h-4 w-4 rounded border-slate-300 accent-[#0B3B82]"
              {...form.register("isActive")}
            />
            <span>Group Aktif</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFormOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>{editingGroup ? "Simpan Perubahan" : "Tambah Group"}</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Group */}
      <Modal
        open={Boolean(deletingGroup)}
        onClose={() => setDeletingGroup(null)}
        title="Hapus Group"
        description="Tindakan ini akan menghapus group dari database secara permanen."
        maxWidthClassName="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus group{" "}
          <span className="font-semibold text-slate-900">
            {deletingGroup?.name} ({deletingGroup?.code})
          </span>
          ?
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingGroup(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingGroup) deleteMutation.mutate(deletingGroup.id);
            }}
            className="bg-red-600 hover:bg-red-700"
          >
            {deleteMutation.isPending ? "Menghapus..." : "Ya, Hapus Group"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
