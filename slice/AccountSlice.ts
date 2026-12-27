import { createSlice } from "@reduxjs/toolkit";
import { accountAPI } from "@/utils/apiService";
import type { Id } from "@/types/api";
import type { Address, AddressInput, Profile } from "@/types/models";
import { andThen, createApiThunk } from "./utils/createApiThunk";
import { trackAsync } from "./utils/trackAsync";

/** Storefront › My account: profile name and the address book. */
export interface AccountState {
  profile: Profile | null;
  addresses: Address[];
  isProfileLoading: boolean;
  isSavingProfile: boolean;
  isAddressesLoading: boolean;
  isSavingAddress: boolean;
  isDeletingAddress: boolean;
  error: string | null;
  updateError: string | null;
  lastMessage: string | null;
}

const initialState: AccountState = {
  profile: null,
  addresses: [],
  isProfileLoading: false,
  isSavingProfile: false,
  isAddressesLoading: false,
  isSavingAddress: false,
  isDeletingAddress: false,
  error: null,
  updateError: null,
  lastMessage: null,
};

export const fetchProfile = createApiThunk("account/fetchProfile", () => accountAPI.getProfile());
export const updateProfile = createApiThunk("account/updateProfile", (input: { name: string }) => accountAPI.updateProfile(input));
export const fetchAddresses = createApiThunk("account/fetchAddresses", () => accountAPI.getAddresses());
/** Re-reads the list afterwards because making one address default changes the others. */
export const createAddress = createApiThunk("account/createAddress", (input: AddressInput) =>
  andThen(accountAPI.createAddress(input), () => accountAPI.getAddresses()),
);
export const updateAddress = createApiThunk("account/updateAddress", ({ id, input }: { id: Id; input: Partial<AddressInput> }) =>
  andThen(accountAPI.updateAddress(id, input), () => accountAPI.getAddresses()),
);
export const deleteAddress = createApiThunk("account/deleteAddress", (id: Id) =>
  andThen(accountAPI.deleteAddress(id), () => accountAPI.getAddresses()),
);

const accountSlice = createSlice({
  name: "account",
  initialState,
  reducers: {
    clearAccountError: (state) => {
      state.error = null;
      state.updateError = null;
    },
    clearAccountMessage: (state) => {
      state.lastMessage = null;
    },
    resetAccount: () => initialState,
  },
  extraReducers: (builder) => {
    trackAsync(builder, fetchProfile, { flag: "isProfileLoading", onFulfilled: (s, p) => void (s.profile = p.data) });
    trackAsync(builder, updateProfile, {
      flag: "isSavingProfile",
      errorKey: "updateError",
      onFulfilled: (s, p) => {
        s.profile = p.data;
        s.lastMessage = p.message;
      },
    });
    trackAsync(builder, fetchAddresses, { flag: "isAddressesLoading", onFulfilled: (s, p) => void (s.addresses = p.data) });
    const onAddressSaved = { flag: "isSavingAddress", errorKey: "updateError" } as const;
    const saveAddresses = (s: { addresses: Address[]; lastMessage: string | null }, p: { data: Address[]; message: string }) => {
      s.addresses = p.data;
      s.lastMessage = p.message;
    };
    trackAsync(builder, createAddress, { ...onAddressSaved, onFulfilled: saveAddresses });
    trackAsync(builder, updateAddress, { ...onAddressSaved, onFulfilled: saveAddresses });
    trackAsync(builder, deleteAddress, { flag: "isDeletingAddress", onFulfilled: (s, p) => void (s.addresses = p.data) });
  },
});

export const { clearAccountError, clearAccountMessage, resetAccount } = accountSlice.actions;

type Root = { account: AccountState };
export const selectAccount = (state: Root) => state.account;
export const selectProfile = (state: Root) => state.account.profile;
export const selectAddresses = (state: Root) => state.account.addresses;
export const selectDefaultAddress = (state: Root) => state.account.addresses.find((a) => a.is_default) ?? state.account.addresses[0] ?? null;
export const selectAccountError = (state: Root) => state.account.error;
export const selectAccountUpdateError = (state: Root) => state.account.updateError;

export default accountSlice.reducer;
