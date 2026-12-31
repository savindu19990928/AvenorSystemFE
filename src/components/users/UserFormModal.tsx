import React, { useState } from 'react';
import type { BrandCode, Role, StaffUser } from '../../types/api';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import { rolesForBrand, ROLE_LABELS } from '../../data/workflow';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

interface UserFormState {
  username: string;
  password: string;
  email: string;
  first_name: string;
  last_name: string;
  brand_code: BrandCode;
  user_type: Role;
  department: string;
  phone: string;
}

export function UserFormModal(props: {
  open: boolean;
  user?: StaffUser | null;
  onClose: () => void;
  onDone: () => void;
}) {
  if (!props.open) return null;
  return <UserFormModalContent key={props.user?.id ?? 'new'} {...props} />;
}

function UserFormModalContent({
  user,
  onClose,
  onDone
}: {
  open: boolean;
  user?: StaffUser | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { isSuperuser } = useAuth();
  const { activeBrandCode } = useBrands();
  const initialBrandCode: BrandCode = user
    ? user.brand_code === 'GEMORA' || user.brand_name?.toLowerCase().includes('gemora')
      ? 'GEMORA'
      : 'ZEVORA_CUSTOM'
    : activeBrandCode;
  const [form, setForm] = useState<UserFormState>({
    username: user?.username ?? '',
    password: '',
    email: user?.email ?? '',
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    brand_code: initialBrandCode,
    user_type: user?.user_type ?? 'SALES',
    department: user?.department ?? '',
    phone: user?.phone ?? ''
  });
  const { run, pending, fieldErrors } = useAction();

  const availableRoles = rolesForBrand(form.brand_code);

  const set =
    (k: keyof UserFormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = e.target.value;
      setForm((f) => {
        if (k === 'brand_code') {
          const nextBrand = value as BrandCode;
          const nextRole = nextBrand !== 'GEMORA' && f.user_type === 'SALESMAN' ? 'SALES' : f.user_type;
          return { ...f, brand_code: nextBrand, user_type: nextRole };
        }
        return { ...f, [k]: value };
      });
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { password, username, brand_code, ...rest } = form;
    const res = user
      ? await run(
          () =>
            api.patch(`/api/core/users/${user.id}/`, {
              ...rest,
              ...(isSuperuser ? { brand_code } : {}),
              ...(password ? { password } : {})
            }),
          'Staff account updated'
        )
      : await run(
          () =>
            api.post('/api/core/users/', {
              username,
              password,
              brand_code,
              ...rest
            }),
          'Staff account created'
        );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={user ? `Edit ${user.username}` : 'New staff account'}
      description="Every non-superuser belongs strictly to one brand. Salesman is available only in Gemora."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="user-form" loading={pending}>
            {user ? 'Save changes' : 'Create account'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Brand" htmlFor="u-brand" required error={fieldErrors.brand_code || fieldErrors.brand}>
          <select
            id="u-brand"
            disabled={!isSuperuser}
            className={inputClass}
            value={form.brand_code}
            onChange={set('brand_code')}
          >
            <option value="ZEVORA_CUSTOM">Zevora Custom</option>
            <option value="GEMORA">Gemora</option>
          </select>
        </Field>
        <Field label="Role" htmlFor="u-role" required error={fieldErrors.user_type}>
          <select id="u-role" className={inputClass} value={form.user_type} onChange={set('user_type')}>
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Username" htmlFor="u-username" required error={fieldErrors.username}>
          <input id="u-username" required disabled={!!user} className={inputClass} value={form.username} onChange={set('username')} />
        </Field>
        <Field
          label={user ? 'New password' : 'Password'}
          htmlFor="u-pass"
          required={!user}
          hint={user ? 'Leave blank to keep the current password.' : undefined}
          error={fieldErrors.password}
        >
          <input
            id="u-pass"
            type="password"
            autoComplete="new-password"
            required={!user}
            className={inputClass}
            value={form.password}
            onChange={set('password')}
          />
        </Field>
        <Field label="First name" htmlFor="u-first">
          <input id="u-first" className={inputClass} value={form.first_name} onChange={set('first_name')} />
        </Field>
        <Field label="Last name" htmlFor="u-last">
          <input id="u-last" className={inputClass} value={form.last_name} onChange={set('last_name')} />
        </Field>
        <Field label="Email" htmlFor="u-email" error={fieldErrors.email}>
          <input id="u-email" type="email" className={inputClass} value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Phone" htmlFor="u-phone">
          <input id="u-phone" className={inputClass} value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="Department" htmlFor="u-dept" className="sm:col-span-2">
          <input id="u-dept" className={inputClass} value={form.department} onChange={set('department')} />
        </Field>
      </form>
    </Modal>
  );
}
