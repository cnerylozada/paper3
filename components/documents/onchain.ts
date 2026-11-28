import { address, signature } from "@solana/kit";
import * as multisig from "@sqds/multisig-kit";
import type { AppClient } from "@/lib/solana";

export type TxInfo = { blockTime: number | null; slot: number } | null;

// When and in which slot each transaction was confirmed (null if the RPC
// does not find it). The block time is the date that counts as proof, not the
// one in Supabase
export const getTxInfoMap = async (
  client: AppClient,
  signatureList: string[],
) => {
  const infoList = await Promise.all(
    signatureList.map(async (sig): Promise<TxInfo> => {
      try {
        const tx = await client.rpc
          .getTransaction(signature(sig), {
            encoding: "json",
            maxSupportedTransactionVersion: 0,
          })
          .send();
        if (!tx) return null;
        return {
          blockTime: tx.blockTime == null ? null : Number(tx.blockTime),
          slot: Number(tx.slot),
        };
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(signatureList.map((sig, i) => [sig, infoList[i]]));
};

// Vault 0 of the squad: where every asset of a team collection is held
export const getVaultAddress = async (multisigPda: string) => {
  const [vaultPda] = await multisig.getVaultPda({
    multisigPda: address(multisigPda),
    index: 0,
  });
  return vaultPda.toString();
};
