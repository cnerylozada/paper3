import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ApproveProposalButton } from "./ApproveProposalButton";
import { ExecuteProposalButton } from "./ExecuteProposalButton";
import { shortenAddress } from "@/components/utils";
import type { getPendingAssetListByCollection } from "@/server/assets";
import type { CollectionDetail } from "@/server/collections";

type PendingAsset = Awaited<
  ReturnType<typeof getPendingAssetListByCollection>
>[number];

// Only team collections: the versions that wait for the members' approval.
// Every member must approve (threshold = members) before the creator mints
export const TeamApprovalList = ({
  userId,
  multisigPda,
  memberList,
  pendingList,
}: {
  userId: string;
  multisigPda: string;
  memberList: CollectionDetail["memberList"];
  pendingList: PendingAsset[];
}) => (
  <section className="flex flex-col gap-4">
    {pendingList.map((asset) => {
      const approved = (id: string) => asset.approvedUserIdList.includes(id);
      const mine = approved(userId);
      const total = memberList.length;
      const count = memberList.filter((m) => approved(m.userId)).length;
      const creator = memberList.find((m) => m.isCreator);
      const isCreator = creator?.userId === userId;
      const ready = count === total; // every member approved
      return (
        <Card
          key={asset.id}
          className={
            (ready ? isCreator : !mine) ? "ring-2 ring-primary" : undefined
          }
        >
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {ready
                  ? isCreator
                    ? "Ready for you to mint"
                    : "Waiting for the creator to mint"
                  : mine
                    ? "Waiting for the others"
                    : "Waiting for your approval"}
              </span>
              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {count} of {total} approved
              </Badge>
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-semibold">
                Publish {asset.version} ·{" "}
                {asset.version === "v1.0"
                  ? "first version"
                  : asset.version.endsWith(".0")
                    ? "new major"
                    : "minor update"}
              </h3>
              <p className="text-sm text-muted-foreground">
                Proposed by{" "}
                {creator
                  ? shortenAddress(creator.walletAddress)
                  : "the creator"}{" "}
                (creator) ·{" "}
                {new Date(asset.created_at).toLocaleString("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>

            <div className="flex flex-col gap-1 rounded-lg bg-muted/60 p-3 text-sm">
              <p>
                <span className="font-semibold">Title:</span> {asset.title}
              </p>
              {asset.whats_new && (
                <p>
                  <span className="font-semibold">What&apos;s new:</span>{" "}
                  {asset.whats_new}
                </p>
              )}
            </div>

            <ul className="flex flex-col">
              {memberList.map((member, index) => (
                <li key={member.userId}>
                  {index > 0 && <Separator />}
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <span className="font-mono text-sm">
                      {shortenAddress(member.walletAddress)}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {member.isCreator && (
                        <Badge className="bg-primary/10 text-primary">
                          Creator
                        </Badge>
                      )}
                      {member.userId === userId && <Badge>You</Badge>}
                      {approved(member.userId) ? (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300">
                          Approved
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          {member.userId === userId
                            ? "Waiting for you"
                            : "Waiting"}
                        </Badge>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-start gap-2">
                {/* Always mounted: it keeps the result of the approval after the page refreshes */}
                <ApproveProposalButton
                  assetId={asset.id}
                  multisigPda={multisigPda}
                  transactionIndex={asset.transaction_index!}
                  approved={mine}
                />
                {isCreator && (
                  <ExecuteProposalButton
                    assetId={asset.id}
                    multisigPda={multisigPda}
                    transactionIndex={asset.transaction_index!}
                    ready={ready}
                  />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {[
                  !mine && "Approving is recorded on Solana with your wallet.",
                  isCreator &&
                    !ready &&
                    `Execute unlocks when every member approves (${count} of ${total}).`,
                  ready &&
                    (isCreator
                      ? `Executing mints ${asset.version} on Solana.`
                      : `The creator will execute it to mint ${asset.version}.`),
                ]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            </div>
          </CardContent>
        </Card>
      );
    })}
  </section>
);
