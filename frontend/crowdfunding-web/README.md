# CrowdFunding

Donatori pregledaju kampanje, uplaćuju ETH i glasaju o pojedinačnim zahtevima za isplatu. Autor kampanje upravlja njome u odeljku **Moje kampanje**.

## Lokalno pokretanje

Potrebni su Node.js 22.12 ili noviji, npm, Foundry (`forge` i `anvil`) i MetaMask. Komande se pokreću iz korena repozitorijuma osim kada je druga putanja navedena.

### 1. Pokreni lokalnu mrežu

U prvom terminalu pokreni Anvil i ostavi ga da radi.

```sh
anvil --chain-id 31337
```

Anvil ispisuje testne adrese i njihove privatne ključeve. Adrese već imaju testni ETH. Ovi ključevi su javno poznati. Koristi ih samo na lokalnom Anvilu i drži testne naloge odvojeno od novčanika sa pravim sredstvima.

### 2. Postavi fabriku kampanja

U drugom terminalu, iz korena repozitorijuma, kopiraj prvu adresu iz Anvilovog spiska **Available Accounts** u promenljivu `DEPLOYER`.

```sh
cd contract
DEPLOYER=0xOVDE_UPISI_PRVU_ANVIL_ADRESU
forge create src/factory/CampaignFactory.sol:CampaignFactory \
  --rpc-url http://127.0.0.1:8545 \
  --from "$DEPLOYER" --unlocked --broadcast
```

Sačuvaj adresu iz reda `Deployed to:`. Frontendu je potrebna upravo adresa fabrike.

### 3. Pokreni frontend

U trećem terminalu pređi u frontend.

```sh
cd frontend/crowdfunding-web
npm ci
```

U tom direktorijumu napravi fajl `.env.local` i nalepi adresu iz prethodnog koraka.

```dotenv
VITE_CHAIN_ID=31337
VITE_RPC_URL=http://127.0.0.1:8545
VITE_CAMPAIGN_FACTORY_ADDRESS=0xOVDE_UPISI_ADRESU_FABRIKE
```

```sh
npm run dev
```

Otvori adresu koju ispiše Vite, obično `http://localhost:5173`. Ako se Anvil pokrene ponovo bez sačuvanog stanja, ponovi postavljanje fabrike i ponovo pokreni Vite nakon eventualne promene `.env.local`.

## Četiri naloga u jednom MetaMask novčaniku

Jedan MetaMask može da upravlja sa više Ethereum adresa. Aplikacija identifikuje korisnika po aktivnoj adresi novčanika. Adresa koja kreira kampanju dobija ulogu menadžera te kampanje. Ista adresa može da bude donator u drugoj kampanji.

1. U MetaMask dodaj mrežu **Anvil Local**, RPC URL `http://127.0.0.1:8545`, chain ID `31337` i simbol valute `ETH`. Izaberi tu mrežu.
2. Uvezi prva četiri Anvil testna naloga preko **Import account**, svaki sa odgovarajućim privatnim ključem koji je ispisao Anvil. Označi ih kao **A — menadžer**, **B — donator**, **C — donator** i **D — donator**.
3. Na sajtu klikni **Poveži novčanik**. U MetaMask potvrdi pristup svim testnim adresama ako želiš da ih menjaš iz istog prozora. Pri svakoj promeni proveri skraćenu adresu u navigaciji sajta. Ako se prikaz ne promeni, odjavi adresu na sajtu i poveži izabranu adresu.

## Ručni test stroge većine

| Korak | Radnja | Očekivani rezultat |
| --- | --- | --- |
| 1 | Kao A otvori **Moje kampanje** i kreiraj kampanju sa minimumom `0.01 ETH` i ciljem `1 ETH`. | Kampanja se pojavi na javnoj listi i u odeljku **Moje kampanje** za A. |
| 2 | Kao A otvori javne detalje svoje kampanje. | Prikaz nudi upravljanje kampanjom uz poruku da je sopstvena donacija zabranjena. |
| 3 | Kao B, zatim kao C, doniraj po `0.10 ETH` na javnoj stranici kampanje A. | Kampanja sada ima dva različita donatora. B i C nemaju pristup upravljanju kampanjom A. |
| 4 | Kao A kreiraj dva zahteva za isplatu, na primer **Materijal** za `0.05 ETH` i **Prevoz** za `0.02 ETH`. Kao primaoca upiši adresu D. | Menadžer vidi dva zasebna zahteva i ukupan broj. |
| 5 | Glasaj za **Materijal** kao B, a protiv kao C. Vrati se na prikaz za A. | Jedan glas „Za“ od dva donatora je tačno 50%. Dugme za isplatu je onemogućeno. C ne može kasnije da glasa drugi put o istom zahtevu. |
| 6 | Kao D doniraj `0.10 ETH` i glasaj za **Materijal**. | Dva glasa „Za“ i jedan „Protiv“ daju strogu većinu. Zahtev **Prevoz** i dalje nema glasove. |
| 7 | Kao A izvrši isplatu za **Materijal** i potvrdi transakciju. | Zahtev je označen kao isplaćen, a stanje kampanje je umanjeno za `0.05 ETH`. **Prevoz** ostaje blokiran dok ne dobije sopstvenu većinu. |
| 8 | Kao B kreiraj drugu kampanju. Prebaci se na A i doniraj joj `0.05 ETH`. | A može da donira kampanji čiji je vlasnik B i da glasa o njenim zahtevima. |

Prag se računa prema svim adresama koje su donirale toj kampanji, uključujući one koje još nisu glasale. Jedan novčanik ima jedan glas po zahtevu bez obzira na iznos ili broj uplata. Kada su ukupno četiri donatora, potrebna su tri glasa „Za“.

## Provere projekta

Iz direktorijuma `contract` pokreni `forge test`. Iz direktorijuma `frontend/crowdfunding-web` pokreni `npm run lint` i `npm run build`.

Za Sepoliju je potrebna adresa nove fabrike postavljene na Sepoliji i RPC te mreže. Postavi `VITE_CHAIN_ID=11155111` i odgovarajuće vrednosti za `VITE_RPC_URL` i `VITE_CAMPAIGN_FACTORY_ADDRESS`. Kampanje postojeće fabrike koriste pravila ugovora iz vremena kada su kreirane.
