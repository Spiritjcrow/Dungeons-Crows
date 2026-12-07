import { Check, Coins, Eye, ShoppingBag } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  type GameSession,
  type StoreCategory,
  type StoreItem,
} from '../gameTypes';

type CategoryFilter = 'all' | StoreCategory;

export function StorePanel({
  session,
  playerId,
  items,
  busy,
  onPurchase,
  onEquip,
}: {
  session: GameSession;
  playerId: string;
  items: StoreItem[];
  busy: boolean;
  onPurchase: (itemId: string) => Promise<unknown>;
  onEquip: (itemId: string) => Promise<unknown>;
}) {
  const [category, setCategory] =
    useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] =
    useState<string>('');

  const player =
    session.party.find(member => member.id === playerId);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(items.map(item => item.category))
      ),
    [items]
  );

  const filtered =
    category === 'all'
      ? items
      : items.filter(item => item.category === category);

  const selected =
    items.find(item => item.id === selectedId) ||
    filtered[0] ||
    null;

  if (!player) return null;

  return (
    <section className="panel meta-panel store-panel">
      <div className="meta-heading">
        <div>
          <p className="panel-title">Season 1 Store</p>
          <strong>Cosmetics only · no stat advantage</strong>
        </div>
        <div className="wallet-chip">
          <Coins size={15} />
          {player.cawforgeCoins} Cawforge
        </div>
      </div>

      <div className="store-filters" aria-label="Store categories">
        <button
          className={category === 'all' ? 'active' : ''}
          onClick={() => setCategory('all')}
        >
          All
        </button>

        {categories.map(value => (
          <button
            key={value}
            className={category === value ? 'active' : ''}
            onClick={() => setCategory(value)}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="store-layout">
        <div className="store-list">
          {filtered.map(item => {
            const owned =
              player.ownedItemIds.includes(item.id);
            const equipped =
              player.equippedItemIds.includes(item.id);
            const wingLocked =
              item.category === 'wings' &&
              !player.wingsUnlocked;

            return (
              <article
                className={
                  'store-item rarity-' +
                  item.rarity +
                  (selected?.id === item.id
                    ? ' selected'
                    : '')
                }
                key={item.id}
              >
                <button
                  className="store-inspect"
                  onClick={() => setSelectedId(item.id)}
                >
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {item.rarity} · {item.category}
                    </small>
                  </span>
                  <Eye size={15} />
                </button>

                <div className="store-item-actions">
                  {equipped ? (
                    <span className="owned-state">
                      <Check size={13} /> Equipped
                    </span>
                  ) : owned ? (
                    <button
                      disabled={busy || wingLocked}
                      onClick={() => onEquip(item.id)}
                    >
                      {wingLocked ? 'Earn wings first' : 'Equip'}
                    </button>
                  ) : item.acquisition === 'cawforge' ? (
                    <button
                      disabled={
                        busy ||
                        player.cawforgeCoins <
                          (item.cawforgePrice || 0)
                      }
                      onClick={() => onPurchase(item.id)}
                    >
                      <ShoppingBag size={13} />
                      {item.cawforgePrice} Cawforge
                    </button>
                  ) : item.acquisition === 'premium-preview' ? (
                    <span className="preview-only">
                      Preview only
                    </span>
                  ) : (
                    <span className="owned-state">
                      Starter
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="store-preview">
          {selected ? (
            <>
              <p className="eyebrow">
                {selected.rarity.toUpperCase()} ·{' '}
                {selected.category.toUpperCase()}
              </p>
              <h3>{selected.name}</h3>
              <div className="preview-sigil">
                <ShoppingBag size={40} />
              </div>
              <p>{selected.description}</p>
              <p className="tiny">
                Gameplay stat impact: none.
              </p>
              {selected.acquisition === 'premium-preview' && (
                <p className="tiny">
                  Monetization checkout is intentionally disabled.
                </p>
              )}
            </>
          ) : (
            <p className="tiny">No store item selected.</p>
          )}
        </div>
      </div>
    </section>
  );
}
