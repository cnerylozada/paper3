/* eslint-disable jsx-a11y/alt-text */
import {
  Document,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { explorerTxUrl } from "@/components/utils";
import type { CollectionHistory } from "@/server/history";
import type { TxInfo } from "./onchain";

const BLUE = "#2563eb";
const GREEN = "#15803d";
const RED = "#b91c1c";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 50,
    paddingHorizontal: 40,
    fontSize: 9,
    fontFamily: "Helvetica",
    color: "#111827",
  },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: MUTED },
  small: { fontSize: 7, color: MUTED },
  mono: { fontFamily: "Courier", fontSize: 7.5 },
  label: { fontSize: 7, color: MUTED, letterSpacing: 0.5, marginTop: 6 },
  topBar: { flexDirection: "row", justifyContent: "space-between" },
  brand: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    color: BLUE,
    letterSpacing: 1,
  },
  title: { fontFamily: "Helvetica-Bold", fontSize: 20, marginTop: 6 },
  chipRow: { flexDirection: "row", gap: 4, marginTop: 6 },
  chip: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  summary: {
    backgroundColor: "#eef2ff",
    borderRadius: 6,
    padding: 12,
    marginTop: 14,
    gap: 6,
  },
  card: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 6,
    padding: 12,
    marginTop: 14,
  },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 4 },
  // The timeline is a vertical line with a dot next to each card
  timeline: {
    borderLeftWidth: 1,
    borderLeftColor: BORDER,
    marginLeft: 4,
    paddingLeft: 14,
  },
  dot: {
    position: "absolute",
    left: -18,
    top: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BLUE,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between" },
  tx: { flexDirection: "row", gap: 8, marginTop: 8 },
  qr: { width: 46, height: 46 },
  approvalBox: {
    backgroundColor: "#f9fafb",
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: MUTED,
  },
});

type Author = CollectionHistory["authorList"][number];

const shorten = (address: string) =>
  `${address.slice(0, 6)}...${address.slice(-6)}`;

// 2026-09-30 12:00:44 UTC
const formatTime = (seconds: number | null | undefined) =>
  seconds == null
    ? "date not available"
    : new Date(seconds * 1000).toISOString().replace("T", " ").slice(0, 19) +
      " UTC";

// September 30, 2026
const formatDay = (seconds: number | null | undefined) =>
  seconds == null
    ? "a date not available"
    : new Date(seconds * 1000).toLocaleDateString("en-US", {
        timeZone: "UTC",
        dateStyle: "long",
      });

// "Ana, Luis and Rosa"
const joinNames = (nameList: string[]) =>
  nameList.length < 2
    ? nameList.join("")
    : `${nameList.slice(0, -1).join(", ")} and ${nameList.at(-1)}`;

// One transaction: who signed it, whether Solana still has it, its full
// signature (a link) and a QR that opens it in the explorer
const TxBlock = ({
  title,
  signature,
  info,
  qr,
  showTime = false,
}: {
  title: string;
  signature: string;
  info: TxInfo;
  qr: string;
  showTime?: boolean;
}) => (
  <View style={styles.tx} wrap={false}>
    <Image src={qr} style={styles.qr} />
    <View style={{ flex: 1 }}>
      <Text style={styles.bold}>{title}</Text>
      {showTime && <Text>{formatTime(info?.blockTime)}</Text>}
      <Text style={{ fontSize: 7, color: info ? GREEN : RED }}>
        {info
          ? "Confirmed on Solana when this PDF was generated"
          : "Not found on Solana when this PDF was generated"}
      </Text>
      <Text style={styles.label}>TRANSACTION SIGNATURE</Text>
      <Link
        src={explorerTxUrl(signature)}
        style={[styles.mono, { fontSize: 6, color: BLUE }]}
      >
        {signature}
      </Link>
      <Text style={styles.small}>
        {info ? `Slot ${info.slot} · ` : ""}Scan the QR or click the signature
        to open it in Solana Explorer
      </Text>
    </View>
  </View>
);

// The provenance record of a collection: who the authors are, where the
// versions are held and every transaction in a timeline. `txInfoMap` has the
// on-chain time and slot of each signature, `qrMap` the QR of each signature
// and address
export const CollectionHistoryDocument = ({
  history: { collection, authorList, assetList },
  vault,
  txInfoMap,
  qrMap,
  generatedBy,
}: {
  history: CollectionHistory;
  vault: string | null; // team only
  txInfoMap: Record<string, TxInfo>;
  qrMap: Record<string, string>;
  generatedBy: string; // userId of the member who downloads it
}) => {
  const isTeam = collection.mode === "team";
  const creator = authorList.find((a) => a.isCreator)!;
  const nameOf = (a: Author) => a.name ?? shorten(a.walletAddress);
  // Ana Quispe (bJYzfX...9fPJnK), creator. Only the wallet if there is no name
  const signerOf = (a: Author | undefined, withRole = isTeam) =>
    a
      ? `${a.name ? `${a.name} (${shorten(a.walletAddress)})` : shorten(a.walletAddress)}${
          withRole ? (a.isCreator ? ", creator" : ", co-author") : ""
        }`
      : "an unknown member";
  const authorById = (userId: string) =>
    authorList.find((a) => a.userId === userId);
  const registeredAt = txInfoMap[collection.tx_signature]?.blockTime;
  const generator = authorById(generatedBy);

  return (
    <Document title={`Provenance record · ${collection.name}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topBar}>
          <Text style={styles.brand}>PAPER3 · PROVENANCE RECORD</Text>
          <Text style={styles.muted}>Solana devnet (test network)</Text>
        </View>
        <Text style={styles.title}>{collection.name}</Text>
        <View style={styles.chipRow}>
          <Text style={styles.chip}>
            {isTeam ? `Team of ${authorList.length}` : "Solo"}
          </Text>
          <Text style={styles.chip}>{collection.field}</Text>
          <Text style={styles.chip}>
            {assetList.length} version{assetList.length === 1 ? "" : "s"}{" "}
            published
          </Text>
        </View>

        <View style={styles.summary}>
          <Text>
            This record shows that{" "}
            <Text style={styles.bold}>{joinNames(authorList.map(nameOf))}</Text>{" "}
            registered the research{" "}
            <Text style={styles.bold}>&quot;{collection.name}&quot;</Text> on
            the Solana blockchain on{" "}
            <Text style={styles.bold}>{formatDay(registeredAt)}</Text>
            {isTeam
              ? `, as a team led by ${nameOf(creator)}. Every version was approved by each author with their own wallet before it was published.`
              : "."}
          </Text>
          <Text>
            Each version below is tied to its exact PDF file by a fingerprint,
            and its date is set by the blockchain, not by paper3. A record
            can&apos;t be backdated, so a later copy of this work can&apos;t
            show an earlier date.
          </Text>
        </View>

        <View style={styles.card} wrap={false}>
          <Text style={styles.h2}>{isTeam ? "Authors" : "Author"}</Text>
          {authorList.map((a) => (
            <View key={a.userId} style={{ marginTop: 6 }}>
              <Text>
                <Text style={styles.bold}>{nameOf(a)}</Text>
                {isTeam ? (a.isCreator ? " · creator" : " · co-author") : ""}
              </Text>
              {a.email && (
                <Text style={styles.muted}>
                  Email verified by Google: {a.email}
                </Text>
              )}
              <Text style={styles.mono}>Wallet {a.walletAddress}</Text>
            </View>
          ))}
          <Text style={[styles.small, { marginTop: 8 }]}>
            Name and email were recorded by paper3 at sign-up. The wallet is
            what signs on Solana: every transaction in this record was signed by
            one of these wallets.
          </Text>
        </View>

        <View style={styles.card} wrap={false}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.h2}>Research record</Text>
              <Text style={styles.label}>
                RESEARCH RECORD ID · Metaplex Core collection
              </Text>
              <Text style={styles.mono}>{collection.nft_address}</Text>
              {isTeam && (
                <>
                  <Text style={styles.label}>
                    TEAM ACCOUNT · Squads multisig of the authors
                  </Text>
                  <Text style={styles.mono}>{collection.multisig_pda}</Text>
                  <Text style={styles.label}>
                    TEAM VAULT, HOLDS EVERY VERSION · Squads vault 0
                  </Text>
                  <Text style={styles.mono}>{vault}</Text>
                </>
              )}
            </View>
            <View style={{ alignItems: "center", gap: 2 }}>
              <Image src={qrMap[collection.nft_address]} style={styles.qr} />
              <Text style={styles.small}>Research record</Text>
              {isTeam && vault && (
                <>
                  <Image
                    src={qrMap[vault]}
                    style={[styles.qr, { marginTop: 6 }]}
                  />
                  <Text style={styles.small}>Team vault</Text>
                </>
              )}
            </View>
          </View>
        </View>

        <Text style={[styles.h2, { marginTop: 18 }]}>Timeline</Text>
        <Text style={styles.muted}>
          Oldest first. Dates and times are set by the Solana blockchain, not by
          paper3.
        </Text>
        <View style={styles.timeline}>
          <View style={styles.card} wrap={false}>
            <View style={styles.dot} />
            <View style={styles.cardHeader}>
              <Text style={[styles.bold, { fontSize: 11 }]}>
                Research registered
              </Text>
              <Text style={styles.muted}>{formatTime(registeredAt)}</Text>
            </View>
            <Text style={styles.muted}>
              Title, description and field were written at this moment and
              can&apos;t be changed.
            </Text>
            <TxBlock
              title={`Signed by ${signerOf(creator)}`}
              signature={collection.tx_signature}
              info={txInfoMap[collection.tx_signature]}
              qr={qrMap[collection.tx_signature]}
            />
          </View>

          {assetList.map((asset) => (
            <View key={asset.version} style={styles.card}>
              <View style={styles.dot} />
              <View style={styles.cardHeader}>
                <Text style={[styles.bold, { fontSize: 11 }]}>
                  Version {asset.version.slice(1)} ·{" "}
                  {asset.version.endsWith(".0")
                    ? "new major version"
                    : "update"}
                </Text>
                <Text style={styles.muted}>
                  {formatTime(txInfoMap[asset.mintTxSignature]?.blockTime)}
                </Text>
              </View>
              <Text>{asset.title}</Text>
              <Text style={styles.muted}>
                {asset.whats_new ?? "First version of this major."}
              </Text>
              <Text style={[styles.muted, { marginTop: 2 }]}>
                {asset.document_type} · {asset.language}
              </Text>

              <Text style={styles.label}>DOCUMENT FINGERPRINT · SHA-256</Text>
              <Text style={styles.mono}>
                {asset.docHash ?? "not available"}
              </Text>
              <Text style={styles.small}>
                A unique code computed from the exact PDF file. Changing even
                one comma changes it completely.
              </Text>

              <Text style={styles.label}>
                VERSION RECORD ID · Metaplex Core asset
              </Text>
              <Text style={styles.mono}>{asset.nft_address}</Text>

              <View style={{ marginTop: 8 }}>
                {isTeam ? (
                  <>
                    <Text>
                      <Text style={styles.bold}>Owned by:</Text> the team vault
                      (Squads vault 0), not by one person
                    </Text>
                    <Text>
                      <Text style={styles.bold}>Published by:</Text>{" "}
                      {signerOf(creator)}, after every author approved
                    </Text>
                  </>
                ) : (
                  <Text>
                    <Text style={styles.bold}>Owned and signed by:</Text>{" "}
                    {signerOf(creator)}
                  </Text>
                )}
              </View>

              {isTeam && asset.proposal_tx_signature && (
                <View style={styles.approvalBox}>
                  <Text style={styles.bold}>
                    Co-authorship: approved by {asset.approvalList.length} of{" "}
                    {authorList.length} authors, each with their own wallet
                  </Text>
                  <Text style={styles.label}>
                    APPROVAL REQUEST · Squads proposal #
                    {asset.transaction_index}
                  </Text>
                  <Text style={styles.mono}>{asset.proposal_pda ?? "—"}</Text>
                  <TxBlock
                    title={`Proposed by ${signerOf(creator, false)}`}
                    signature={asset.proposal_tx_signature}
                    info={txInfoMap[asset.proposal_tx_signature]}
                    qr={qrMap[asset.proposal_tx_signature]}
                    showTime
                  />
                  {asset.approvalList.map((a) => (
                    <TxBlock
                      key={a.txSignature}
                      title={`Approved by ${signerOf(authorById(a.userId))}`}
                      signature={a.txSignature}
                      info={txInfoMap[a.txSignature]}
                      qr={qrMap[a.txSignature]}
                      showTime
                    />
                  ))}
                </View>
              )}

              <TxBlock
                title={
                  isTeam
                    ? "Published: version created in the team vault"
                    : "Published: version created"
                }
                signature={asset.mintTxSignature}
                info={txInfoMap[asset.mintTxSignature]}
                qr={qrMap[asset.mintTxSignature]}
              />
            </View>
          ))}
        </View>

        <View style={[styles.card, { gap: 2 }]} wrap={false}>
          <Text style={styles.h2}>How to check this record</Text>
          <Text>
            <Text style={styles.bold}>1. Check a date:</Text> scan any QR code
            (or click the signature). Solana Explorer shows the date, the wallet
            that signed and the record IDs. It doesn&apos;t depend on paper3.
          </Text>
          <Text>
            <Text style={styles.bold}>2. Check a file:</Text> run{" "}
            <Text style={styles.mono}>shasum -a 256 paper.pdf</Text> and compare
            it with the fingerprint of a version.
          </Text>
          <Text>
            <Text style={styles.bold}>3. What it proves:</Text> the file
            existed, signed by these authors&apos; wallets, at least since that
            date.
          </Text>
          {isTeam && (
            <Text>
              <Text style={styles.bold}>4. Co-authors:</Text> each author&apos;s
              approval is its own transaction, so it stays on the blockchain
              even if the approval request is later closed.
            </Text>
          )}
          <Text style={[styles.small, { marginTop: 6 }]}>
            This PDF is a summary. If it ever disagrees with the blockchain, the
            blockchain is right.
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            Generated {formatTime(Math.floor(Date.now() / 1000))} by{" "}
            {signerOf(generator, false)} · Issued on Solana devnet (test
            network)
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} / ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
};
