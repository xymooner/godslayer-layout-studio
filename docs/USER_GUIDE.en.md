# Godslayer Layout Studio user guide

[Get the standalone HTML](https://github.com/xymooner/godslayer-layout-studio/blob/main/index.html) · [ZIP alternative](https://github.com/xymooner/godslayer-layout-studio/raw/refs/heads/main/downloads/Godslayer-Layout-Studio.zip) · [中文操作指南](USER_GUIDE.zh-CN.md) · [Project home](../README.md)

Follow **Get the standalone HTML** and click **↓ Download raw file** at the top right of the GitHub file toolbar. Open the saved **index.html** in your browser. No extraction is required. Select **English** at the top right. You can try the Peugeot 207 hatchback straight away and add your own vehicle later.

| What do you want to find out? | Start here |
| --- | --- |
| How much mass do lighter wheels save? | [Remove 1 kg per wheel](#wheels) |
| What changes if I widen the fenders or move the wheels out? | [Compare fender width and rear track](#track) |
| Where does the mass go if I change the drivetrain? | [Compare FF, FR, AWD and a 718-style MR](#layout) |
| How do I use my car, check an estimate, or share a build? | [Vehicle profile](#vehicle) · [Sensitivity and scale readings](#sensitivity) · [Save and share](#share) |

<a name="wheels"></a>
## Try this first: lighter wheels

1. Open **Before and after**. Select **Stock · Front-engine FWD**. On a custom vehicle, the stock option shows its drivetrain.
2. Select **Unsprung mass only → Example · remove 1 kg per wheel**. For your own values, both axle fields take **kg per wheel**. For a front-only change, enter `−1` at the front and `0` at the rear. Press Enter or leave the field.
3. Read **Vehicle mass change** and the results table. On the stock example, you should see these numbers.

| Reading | Before | After |
| --- | ---: | ---: |
| Total vehicle mass | 1,040 kg | 1,036 kg |
| Total front unsprung mass | 78 kg | 76 kg |
| Total rear unsprung mass | 72 kg | 70 kg |

Two wheels per axle means that saving 1 kg per wheel saves 2 kg per axle. The wheel-hop frequency estimate holds vertical stiffness constant. Predicting grip on bumps also requires tire and damper data.

<a name="track"></a>
## Separate fender width from track width

**Widen the fenders only.** In **Before and after**, keep the stock vehicle and select **Fenders only → Example · fenders +10 mm per side**. Both fender margins increase by **10 mm per side**. Only the fender change is active in this mode. The model keeps vehicle mass and wheel loads constant. A negative margin means that the tire protrudes beyond the fender with the wheels straight.

**Move the rear wheels out.** Keep A as your reference and edit only B.

1. In **Layout comparison**, select **Copy A to B** on card B. This replaces the current comparison setup. Use **＋ Save version** first if you want to keep it.
2. On card B, select **Edit track and fenders**. Check that **B · Comparison** is active. In the **rear** row, click **Full track +40** once. Starting at 1,430 mm gives **1,470 mm** of rear track, or 20 mm outward per wheel. If typing in the rear **Track width (wheel center to center)** field, enter the final value, `1470`.
3. Read **Rear · coverage per side**. With the example's 195 mm rear tires and estimated 1,670 mm fender width, the margin falls from **22.5 to 2.5 mm per side**.
4. Open **Braking and wheel loads → A/B layout comparison → Left turn with braking**. At 0.50 g braking and 0.25 g cornering left, rear load transfer to the right falls from roughly **35.26 to 34.30 kgf**. For transfer between the front and rear axles alone, select **Straight-line braking**.

For a temporary what-if, use **Before and after → Stock → Combined**, set the other changes to zero, and enter `40` in the rear **Full track width** field. This field takes the *change*. A static fender margin leaves suspension travel and full-lock clearance to check on the car.

<a name="layout"></a>
## Compare a drivetrain swap

1. Open **Layout comparison**. Keep A's **Baseline drivetrain** on front-engine FWD (FF). Set B's **Comparison drivetrain** to front-engine RWD (FR). Read the total mass and axle shares on both cards, then the **B − A** difference below.
2. On the stock 207 example, A is about **1,040 kg with 63.8% on the front axle**. B is about **1,058 kg with 58.4% on the front axle**. The rear static load share rises by roughly **5.40 percentage points**. Try front-engine AWD in the same selector. The architecture changes the included driveline components and can change the total mass.
3. To try the 718-style mid-engine layout, select **Edit layout** on **B**. Check that B shows **Editing**. Under **Component parameters**, select **Apply 718-style mid-engine layout**. This sets the selected side to MR and resets its engine, differential and gearset x/y position overrides. On the diagram, the engine sits ahead of the rear axle, the differential output sits near the axle, and the gearset sits farther back. The differential and gearset can share a housing. Use **Layout details ↗ → Side x–z** to inspect height.
4. Below the B − A results, select **Edit the shared operating conditions ↗**. Compare **Straight-line braking** with **Left turn with braking** and read the front axle and outside right wheels. The center of gravity comes from the mass layout. The **center of load** tracks the resultant wheel reactions and moves forward under braking and outward in a turn.

For the main A/B comparison, start from the relevant car card. The separate **Powertrain** and rear-axle packaging workspaces use the legacy packaging drafts. Treat the 718 layout as a reference arrangement and check envelopes, mounts and half-shafts for an actual swap.

<a name="vehicle"></a>
## Set up your car

Open **Vehicle profile → New vehicle**, enter the **Vehicle name**, choose its **Stock drivetrain layout**, and enter the wheelbase and tracks you know. Select **Create and switch vehicle**. Unknown chassis dimensions can use the marked 207 example estimates. CG height is the height of the center of gravity above the ground.

For axle-scale data, 600 kg at the front and 400 kg at the rear gives **Total mass on scales = 1,000 kg** and **Front axle share of total mass = 60%**. Take both readings in the same loading condition. To edit the profile later, use **Edit current vehicle → Apply to current vehicle**.

<a name="sensitivity"></a>
## How much does the answer depend on the estimates?

- On card B, select **Estimate sensitivity ↓** and choose **Rear static load share**. In the FF-to-FR example above, **Nominal B − A** is **+5.40 percentage points** and the **Tested B − A range** is about **+4.62 to +6.28**. Every sampled case puts more weight on B's rear axle as a share of its total. If a different comparison straddles zero, the ranking can reverse.
- Read **What to verify first**. Expand **Edit uncertainty ranges**, adjust **Variation ±** for an input, then select **Apply range**. **Inspect the extreme cases** shows which sampled inputs produced each endpoint. These are scenario results, without a statistical confidence level.
- For an independent check, open **Vehicle profile → Validate against scale readings**. Select A or B under **Layout to record**, then **Lock current static prediction**. Enter fresh front and rear readings under matched occupant, fuel and cargo conditions, and select **Save scale readings**. A positive **Predicted − measured** means the prediction was high. Use readings separate from those used to calibrate the profile.

<a name="share"></a>
## Save a version and share it

Choose **＋ Save version**, give the setup a **Version name**, and record the one change under **Design notes**. Names such as “Stock baseline” and “Rear track +40 mm” are easier to compare later.

In **Version garage**, choose **Export JSON** for a saved build or **Export current draft** for the current setup. The recipient chooses **Import JSON**, then **Load layout** on the new garage entry. Take the JSON with you when switching browsers or computers.
