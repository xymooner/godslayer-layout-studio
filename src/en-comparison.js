
(function comparisonEnglish(root) {
  'use strict';

  const layouts = {
    '前置前驱':'Front-engine FWD', '前置后驱':'Front-engine RWD',
    '前置四驱':'Front-engine AWD', '中置后驱':'Mid-engine RWD',
    '718 式中置后驱':'718-style mid-engine RWD',
    'A 原车':'A · Baseline', 'B 对照':'B · Comparison',
    'A 方案原车驱动布局':'Drivetrain layout for baseline A',
    'B 方案对照驱动布局':'Drivetrain layout for comparison B',
    '原车驱动布局':'Baseline drivetrain', '对照驱动布局':'Comparison drivetrain',
    '原车方案':'Baseline A', '对照方案':'Comparison B', '架构明细 ↗':'Layout details ↗',
    '复制 A 到 B，包括架构与部件校正':'Copy A to B, including the layout and component overrides',
    '复制 A 到 B':'Copy A to B', '复制原车到对照':'Copy A to B', '估算影响 ↓':'Estimate sensitivity ↓',
    '对照轮荷 ↓':'Compare wheel loads ↓', '调轮距与宽体':'Edit track and widebody',
    '正在编辑的布局':'Active layout', '编辑中':'Editing', '编辑方案':'Edit layout',
    '原车与移植工作台 ↗':'Architecture details ↗',
    '此布局与当前校准值不兼容。':'This layout is incompatible with the current calibration.',
    '未能复制，请核对当前布局。':'Could not copy the layout. Check the current settings.',
    'A 的架构和部件校正已复制到 B。':'Layout and component overrides copied from A to B.',
    '当前布局无法计算':'This layout cannot be evaluated.',
    '请核对质量与安装坐标。':'Check the masses and mounting coordinates.',
    '发动机 → 变速箱 → 前差速器 → 前轮':'Engine → gearbox → front differential → front wheels',
    '发动机 → 变速箱 → 传动轴 → 后差速器 → 后轮':'Engine → gearbox → propshaft → rear differential → rear wheels',
    '前差速器 → 前轮　｜　分动机构 → 传动轴 → 后差速器 → 后轮':'Front differential → front wheels | transfer case → propshaft → rear differential → rear wheels',
    '中置发动机 → 纵置变速箱 → 后差速器 → 后轮':'Mid-mounted engine → longitudinal gearbox → rear differential → rear wheels',
    '动力传递':'Torque path', '空间顺序':'Physical order', '从车头到车尾':'Front to rear',
    '差速器质心':'Differential centre', '齿轮组质心':'Gearset centre',
    '共壳':'Shared housing', '纵向齐平':'at the same longitudinal position',
    '部件参数':'Component parameters', '布局差值':'Layout differences',
    '整车质量':'Vehicle mass', '总质量':'Total mass', '后轴静载占比':'Rear static load share',
    '前轴静载占比':'Front static load share', '纵向质心':'Longitudinal CG',
    '横向质心':'Lateral CG', '质心高度':'CG height', '后轴静载':'Rear static load',
    '前轴静载':'Front static load', '横摆惯量':'Yaw inertia', '前轮距':'Front track', '后轮距':'Rear track',
    '左前轮荷':'Front left wheel load', '右前轮荷':'Front right wheel load',
    '左后轮荷':'Rear left wheel load', '右后轮荷':'Rear right wheel load',
    '左前':'Front left', '右前':'Front right', '左后':'Rear left', '右后':'Rear right',
    '轮距与四轮载荷':'Track and wheel loads', '轮距与四轮轮荷':'Track and wheel loads',
    '返回制动与轮荷':'Open braking and wheel loads', '当前工况':'Current operating point',
    '后轴占比的差值按百分点计。':'Changes in rear load share are shown in percentage points.',
    '指标':'Metric', '正在编辑的布局':'Active layout',
    '选择要编辑的部件':'Choose a component to edit',
    '纵向位置 x':'Longitudinal position x', '横向位置 y':'Lateral position y',
    '距地高度 z':'Height above ground z', '部件质量':'Component mass',
    '横摆回转半径 k':'Yaw radius of gyration k', '横摆回转半径':'Yaw radius of gyration',
    'x 从前轴向车尾增加，y 向车辆右侧增加，z 从地面向上增加。回转半径描述部件自身的质量分布。':
      'x increases rearward from the front axle, y to the right, and z upward from the ground. The radius of gyration describes the mass distribution within the component.',
    '本方案轴距':'Wheelbase for this layout', '恢复继承轴距':'Use inherited wheelbase',
    '部件后移 100 mm':'Move the component 100 mm rearward', '恢复本部件基准':'Reset this component',
    '撤销上次修改':'Undo last change', '恢复车辆基准':'Restore vehicle baseline',
    '套用 718 式中置后驱布置':'Apply 718-style mid-engine layout',
    '当前布局尚无可计算的部件。':'No component is available for this layout.',
    '存在负静态轴荷，质心投影已越过轴线。请核对部件质量与坐标。':
      'A static axle load is negative. The projected CG lies outside the wheelbase. Check the component masses and coordinates.',
    '在这组质量下，移动当前部件不会改变整车绕自身质心的横摆惯量。':
      'With these masses, moving the selected component leaves the yaw inertia about the vehicle CG unchanged.',
    '未能应用这次修改，原有参数已保留。':'The change could not be applied. The previous values are still in use.',
    '已更新本方案轴距。':'Wheelbase updated for this layout.',
    '已更新所选部件。':'Selected component updated.', '部件已后移 100 mm。':'Component moved 100 mm rearward.',
    '已恢复此部件的基准参数。':'Baseline values restored for this component.',
    '已撤销上次修改。':'Last change undone.',
    '已为所选方案载入 718 式中置后驱参考布置。':'The 718-style mid-engine reference layout is now applied to this side.',
    '后桥总成':'Rear axle assembly','前桥总成':'Front axle assembly','中置发动机':'Mid-mounted engine',
    '前置发动机':'Front-mounted engine','主减速器与差速器':'Final drive and differential',
    '变速箱齿轮组':'Transmission gearset', '主变速齿轮组':'Main gearset',
    '变速齿轮组':'Gearset', '纵置变速箱':'Longitudinal gearbox','纵向传动轴':'Propshaft',
    '四驱后差速器':'AWD rear differential','转移机构':'Transfer case', '分动机构 / 中央耦合器':'Transfer case / centre coupling',
    '分动机构':'Transfer case', '前差速器':'Front differential', '后差速器与主减速':'Rear differential and final drive',
    '前差速器与主减速':'Front differential and final drive', '后差速器':'Rear differential',
    '前轴簧下总成':'Front unsprung assembly','后轴簧下总成':'Rear unsprung assembly',
    '车身与固定件':'Body and fixed components','驾驶员':'Driver','油箱与燃油':'Fuel tank and fuel',
    '差速器':'Differential', '发动机':'Engine', '变速箱':'Gearbox',
    '齿轮组':'Gearset','传动轴':'Propshaft','前轮':'Front wheels','后轮':'Rear wheels',
    '前轴':'Front axle','后轴':'Rear axle','车头':'Front','车尾':'Rear','轴距':'Wheelbase',
    '原车':'Baseline','对照':'Comparison', '百分点':'percentage points'
  };

  const architecture = {
    '原车与移植':'Baseline and conversion', '原车与移植布局':'Baseline and conversion layouts',
    '当前车辆':'Current vehicle', '选定原车与对照布局。两侧可选相同架构，以比较部件移动或减重。':
      'Choose the baseline and comparison layouts. Select the same layout on both sides to isolate a component move or a weight reduction.',
    '示意图视角':'Diagram view','俯视 x–y':'Plan x–y','侧视 x–z':'Side x–z',
    '编辑哪一侧':'Side to edit','部件':'Component',
    '部件校正':'Component overrides','恢复此部件默认':'Reset this component',
    '发动机降低 20 mm':'Lower engine by 20 mm','撤销此部件校正':'Reset component overrides',
    '原车质心高度':'Baseline CG height','实测整车质心高度':'Measured vehicle CG height',
    '整车质心高度范围':'Vehicle CG height range','不确定区间':'Uncertainty range',
    '下限':'Lower limit','上限':'Upper limit','清除区间':'Clear range','应用区间':'Apply range',
    '当前部件沿用此布局的基准值。':'This component uses the baseline values for its layout.',
    '此部件已单独校正。其余字段沿用此布局的基准。':
      'This component has overrides. Its other fields use the baseline values for the layout.',
    '占比差值单位为百分点。':'Load-share differences are in percentage points.',
    '已到达四轮接地边界，载荷数值仅用于识别卸载。':
      ' has reached the four-wheel contact limit. Use the load values only to identify unloading.',
    '当前原车参数无法计算这组区间。':'The baseline parameters do not support this range.',
    '可留空。区间估算独立于上方的标称质心和轴荷结果。':
      'Optional. The range is evaluated separately from the nominal CG and axle loads above.',
    '动力总成各部件高度同步 ±30 mm，受离地高度范围约束。':
      'All drivetrain components move up or down together by 30 mm, within their permitted height limits.',
    '改变所选部件高度，可在差值表查看整车质心高及制动载荷转移。':
      'Change the selected component height to see its effect on vehicle CG height and braking load transfer in the table.',
    '参数超出该布局的可用范围。':'The parameter is outside the range for this layout.',
    '修改未能应用，请核对质量、位置和校准值。':'Could not apply the change. Check the mass, position and calibration values.',
    '已更新驱动布局。':'Drivetrain layout updated.', '已更新原车质心高度基准。':'Baseline CG height updated.',
    '质心高度范围为 0 至 2,000 mm。':'CG height must be between 0 and 2,000 mm.',
    '此部件已恢复布局基准。':'Component restored to the layout baseline.',
    '请填写 0 至 2,000 mm 的上下限，并确保下限不大于上限。':
      'Enter both limits between 0 and 2,000 mm. The lower limit must be at or below the upper limit.',
    '已更新原车整车质心高度范围。':'Baseline vehicle CG height range updated.',
    '已清除整车质心高度范围。':'Vehicle CG height range cleared.',
    '对照已复制原车布局和底盘参数，可以单独调整。':'Baseline layout and chassis settings copied to B. You can now edit B independently.',
    '对照已复制原车架构与部件校正，可以单独调整。':'Baseline layout and component overrides copied to B. You can now edit B independently.',
    '复制失败。':'Copy failed.',
    '原车称重或静态前轴占比无效。':'The measured baseline mass or static front axle share is invalid.',
    '原车硬件和称重所需的剩余车身质量超出范围。请复核部件质量。':
      'Reconciling the baseline hardware with the measured weight would put the remaining body mass outside the allowed range. Check the component masses.',
    '手填车身质量与原车总质量称重冲突。请清除车身质量覆盖值，或修改称重数据。':
      'The body mass override conflicts with the measured baseline vehicle mass. Remove the override or revise the measurement.',
    '剩余车身质量为零，无法拟合指定重心或轴荷。':
      'The residual body mass is zero, so the specified CG or axle load cannot be matched.',
    '拟合称重所需的车身重心超出模型范围。':'The body CG needed to match the measured weight is outside the model limits.',
    '手填车身纵向位置与原车前轴占比冲突。请清除车身 x 覆盖值，或修改轴荷数据。':
      'The body x-position override conflicts with the baseline front axle share. Remove the override or revise the axle-load data.',
    '手填车身高度与实测整车重心高度冲突。请清除车身 z 覆盖值，或修改实测高度。':
      'The body height override conflicts with the measured vehicle CG height. Remove the z override or revise the measurement.',
    '架构部件的位置、质量或回转半径超出范围。请核对部件参数。':
      'A component position, mass or radius of gyration is outside the allowed range. Check the component parameters.',
    '工作台原始布局数据无效。':'The original layout data is invalid.',
    '共用底盘或工况无效。':'The chassis settings or operating conditions are invalid.',
    '底盘参数记录无效。':'The stored chassis data is invalid.',
    '轮距、轮胎或底盘参数超出范围。':'A track, tyre or chassis setting is outside the allowed range.',
    '架构选择或实测质心高度无效。':'The selected layout or measured CG height is invalid.',
    '轴距超出范围。':'The wheelbase is outside the allowed range.',
    '重心高度区间必须满足 0 ≤ 下限 ≤ 上限 ≤ 2000 mm。':
      'CG height limits must satisfy 0 ≤ lower limit ≤ upper limit ≤ 2,000 mm.',
    '缺少有效的架构校正记录。':'The layout override record is missing or invalid.',
    '缺少有效的架构部件记录。':'A required layout component record is missing or invalid.',
    '缺少有效的架构部件校正。':'A required layout component override record is missing.',
    '部件不属于所选架构。':'The component does not belong to this layout.',
    '部件质量、位置或回转半径超出范围。':'The component mass, position or radius of gyration is outside the allowed range.',
    '地面':'Ground', '距地高度':'Height above ground', '横向':'Lateral', '制动':'Braking',
    '原车整车质心':'Baseline vehicle CG', '质心高':'CG height', '制动前移':'forward load transfer under braking',
    '已更新原车的部件校正。':'Baseline component overrides updated.',
    '已更新对照的部件校正。':'Comparison component overrides updated.',
    '半轴':'Half-shaft','分动器':'Transfer case'
  };
  const sensitivity = {
    '估算值对结论的影响':'Sensitivity to estimates',
    '要分析的差值指标':'Difference metric to analyse',
    '自动识别共用部件':'Auto-detect shared components',
    '两边使用同一偏差':'Apply the same offset to A and B',
    '两边分别变化':'Vary A and B independently',
    '仅改变 A':'Vary A only','仅改变 B':'Vary B only',
    'A、B 同向变化':'A and B vary together','A、B 分别变化':'A and B vary independently',
    '只变化 A':'Only A varies','只变化 B':'Only B varies','两车均无此项':'Absent from both layouts',
    '此项固定':'Fixed input', '估算':'Estimate','参考资料':'Reference data','实测':'Measured',
    '标称 B − A':'Nominal B − A','测试所得 B − A 范围':'Tested B − A range',
    '优先核实':'What to verify first','查看极值情景':'Inspect the extreme cases',
    '最小差值':'Smallest difference','最大差值':'Largest difference',
    '调整估算范围':'Edit uncertainty ranges','待核实输入':'Input to vary','参数':'Parameter',
    '数据来源':'Data source','浮动量':'Variation', '浮动量 ±':'Variation ±',
    '误差关系':'Relationship between errors','应用范围':'Apply range',
    '制动向前轴转移':'Forward load transfer under braking',
    '质量':'Mass','已测试情景中，B 后轴静载占比更高':'B has a higher rear load share in every tested case.',
    '已测试情景中，B 后轴静载占比更低':'B has a lower rear load share in every tested case.',
    '已测试情景中，B 质心更高':'B has a higher CG in every tested case.',
    '已测试情景中，B 质心更低':'B has a lower CG in every tested case.',
    '已测试情景中，B 整车更重':'B is heavier in every tested case.',
    '已测试情景中，B 整车更轻':'B is lighter in every tested case.',
    '已测试情景中，B 制动时向前转移的载荷更多':'B transfers more load to the front under braking in every tested case.',
    '已测试情景中，B 制动时向前转移的载荷更少':'B transfers less load to the front under braking in every tested case.',
    '已测试情景中，B 横摆惯量更大':'B has greater yaw inertia in every tested case.',
    '已测试情景中，B 横摆惯量更小':'B has lower yaw inertia in every tested case.',
    '当前布局无法比较':'These layouts cannot be compared.',
    '已测试情景中，两方案相同':'Both layouts have the same value in every tested case.',
    '测试中既有差异，也有两方案持平的情景':'The two layouts match in some cases and differ in others.',
    '结论可翻转，B − A 出现正值和负值':'The result can reverse: B − A takes both positive and negative values.',
    '部分情景无解，方向待核实':'Some cases could not be evaluated. The direction of the difference is uncertain.',
    '各输入均取标称值。':'All inputs are at their nominal values.',
    '当前情景不可用。':'This case is unavailable.',
    '。其余输入取标称值。':'. Other inputs use their nominal values.',
    '其余输入取标称值。':'Other inputs use their nominal values.',
    '当前可计算的单项测试中，所选差值均保持标称值。':'In every valid single-input test, the selected difference stays at its nominal value.',
    '单独改变每项输入，按差值偏离标称值的最大幅度排序。':'Inputs are ranked by the largest change from nominal when each varies on its own.',
    '从前轴量取纵向安装位置':'measure the mounting position rearward from the front axle',
    '从车身中线量取横向安装位置':'measure the mounting position from the vehicle centreline',
    '量取离地高度':'measure its height above the ground','核对横摆回转半径':'check its yaw radius of gyration',
    '可先称量':'Start by weighing the ', '可先核实':'Start by checking the ',
    '请输入大于或等于 0 的浮动量。':'Enter a variation of zero or greater.',
    '已有一项使用相同的部件和参数，请更换其中一项。':'This component and parameter are already selected. Choose a different input.',
    '参数无法应用。':'The settings could not be applied.',
    '已应用估算范围。':'Uncertainty ranges applied.',
    '请选择三个估算输入。':'Choose three inputs for the sensitivity analysis.',
    '部件、参数、资料来源或扰动方式无效。':'The selected component, parameter, source or variation mode is invalid.',
    '容差必须为非负数，且不能超过该参数的全量程。':
      'Tolerance must be non-negative and no larger than the full permitted range of this parameter.',
    '同一部件的同一参数只能选择一次。':'Each component and parameter pair can be selected only once.',
    '原车或对照布局无有效结果。':'The baseline or comparison layout has no valid result.',
    '超出模型范围。':' is outside the model limits.',
    '范围仅覆盖已测试的输入组合。':'The range covers only the input combinations tested.',
    '已应用标称值':'Current nominal values','无此项':'Absent',
    '单项影响':'individual effect', '测试范围':'Test range', '标称值':'Nominal value',
    '数据来源仅作记录。':'The data source is recorded for reference.',
    '其余参数沿用当前模型。':'Other parameters follow the current model.',
    '称重':'Weighing', '核实':'Verify'
  };
  const additional = {
  "架构选择或实测重心高度无效。": "The selected layout or measured CG height is invalid.",
  "底盘参数的方案或格式无效。": "The chassis record has an invalid layout or format.",
  "基准车和候选车的轴距应留空或在 1800–3400 mm 范围内。": "Leave the wheelbase blank to inherit it, or enter a value between 1,800 and 3,400 mm for each layout.",
  "718 参考布置标记无效。": "The 718 reference-layout flag is invalid.",
  "重心高度区间需满足 0 ≤ 下限 ≤ 上限 ≤ 2000 mm。": "CG height limits must satisfy 0 ≤ lower limit ≤ upper limit ≤ 2,000 mm.",
  "部件与所选架构不符。": "The selected layout does not contain this component.",
  "部件质量、坐标或回转半径超出范围。": "The component mass, coordinates or radius of gyration is outside the allowed range.",
  "六速齿轮组（含分摊壳体）": "Six-speed gearset (inc. housing share)",
  "变速箱（已扣除差速器）": "Gearbox (excl. differential)",
  "原车底盘或共用工况无效。": "The baseline chassis settings or shared operating conditions are invalid.",
  "取力机构": "Power take-off",
  "纵向 x": "Longitudinal x",
  "横向 y": "Lateral y",
  "离地高度 z": "Height z",
  "回转半径 kz": "Radius of gyration kz",
  "前轴占比": "Front axle share",
  "后轴占比": "Rear axle share",
  "制动向前转移": "Forward load transfer under braking",
  "横向向右转移": "Load transfer to the right",
  "变速箱 → 前差速器 → 前轮　｜　取力机构 → 传动轴 → 后差速器 → 后轮": "Gearbox → front differential → front wheels | power take-off → propshaft → rear differential → rear wheels",
  "中置发动机 → 纵置变速箱 → 主减速器与后差速器 → 后轮": "Mid-mounted engine → longitudinal gearbox → final drive and rear differential → rear wheels",
  "比较单项改装": "Compare a single modification",
  "前 / 后静载": "Front / rear static load",
  "整车质心高": "Vehicle CG height",
  "整车质心　·　车身轮廓为示意。点线显示传动连接，色块定位部件质心。两图采用相同比例。": "Vehicle CG. The body outline is schematic. Dotted lines show drivetrain connections; coloured markers locate the component centres of mass. Both diagrams use the same scale.",
  "部件位置与质量": "Component position and mass",
  "前轴中心线为 x = 0，向车尾为正。y 自车辆中线向右，z 自地面向上。kz 为部件绕自身垂直轴的回转半径。": "x is zero at the front axle and increases rearward. y increases to the right of the vehicle centreline and z upward from the ground. kz is the radius of gyration about the component’s own vertical axis.",
  "撤回此部件校正": "Reset component overrides",
  "对照沿用原车校准后的车身、驾驶员、油箱和车桥。同架构沿用原车全部部件。换架构时，保留单独填写的发动机质量和回转半径，并采用该架构的安装位置。": "B inherits the calibrated body, driver, fuel tank and axles from A. When both layouts match, B inherits all of A’s components. A change of layout preserves explicit engine mass and radius-of-gyration values and uses the mounting position for the new layout.",
  "原车实测整车质心高度": "Measured baseline CG height",
  "含乘员和油量的原车质心高": "Baseline CG height with occupants and fuel",
  "未测量可留空": "Leave blank if unmeasured",
  "原车部件修改后，模型按测量目标拟合共同车身。填写实测质心高时，车身的 z 由拟合决定。留空使用各部件的示例高度。": "After baseline component edits, the model fits the body to the measurement targets. A measured CG height sets the body’s fitted z-coordinate. Leave it blank to use the example component heights.",
  "质量与轴荷差值": "Mass and axle-load differences",
  "查看两方案四轮载荷": "Compare all four wheel loads",
  "对照 − 原车": "B − A",
  "动力总成安装高度的影响": "Effect of drivetrain mounting height",
  "整车质心高度未知时，按范围估算制动转移": "Estimate braking load transfer over a range of CG heights",
  "输入原车整车质心高的上下限。区间读数使用当前原车质量、轴距和制动 g 值，单独估算向前轴转移的载荷。": "Enter lower and upper estimates of the baseline vehicle CG height. The range uses its current mass, wheelbase and braking deceleration to estimate forward load transfer.",
  "原车整车质心高度下限，毫米": "Lower baseline CG height, millimetres",
  "原车整车质心高度上限，毫米": "Upper baseline CG height, millimetres",
  "清除": "Clear",
  "架构假设与 718 参考资料": "Layout assumptions and 718 references",
  "FF 将动力送往前轮。FR 由纵向传动轴带动后差速器。前置 AWD 通过取力机构分流，前、后桥各有差速器。布局切换时保留相应方案独立的部件校正。": "FF drives the front wheels. FR uses a propshaft to drive the rear differential. Front-engine AWD splits torque at a power take-off and uses a differential at each axle. Each layout retains its own component overrides.",
  "MR 参考 2017 年起 718 Cayman（982）G82.00 / G82.20 六速手动传动桥。发动机在后轴前，差速输出近后轴，齿轮箱壳段向车尾延伸。变速齿轮组与主减速器、后差速器分别计入质量，可共壳安装。总成质量、安装坐标和部件形状使用当前车辆的概念模板，未按保时捷实车测绘。": "The MR example follows the 2017-on 718 Cayman (982) G82.00 / G82.20 six-speed manual transaxle. The engine sits ahead of the rear axle, with differential outputs near the axle and the gear casing extending rearward. The gearset and final drive/differential have separate masses and can share a housing. Masses, coordinates and shapes are illustrative values for the selected vehicle, rather than Porsche production measurements.",
  "Porsche 718 Cayman 官方资料 ↗": "Porsche 718 Cayman reference ↗",
  "PET 302-00 壳体图 · 第 112 页 ↗": "PET 302-00 · Housing · p. 112 ↗",
  "PET 302-05 差速器图 · 第 114 页 ↗": "PET 302-05 · Differential · p. 114 ↗",
  "当前输入无法生成此布局。": "The current inputs do not produce a valid layout.",
  "车辆右侧 ↑": "Vehicle right ↑",
  "离地高度 ↑": "Height ↑",
  "俯视": "Plan view",
  "侧视": "Side view",
  "传动和质心示意": "drivetrain and CG diagram",
  "复制 A 到 B，包括架构、部件与底盘设定": "Copy the layout, components and chassis settings from A to B",
  "A 的架构、部件与底盘设定已复制到 B。": "Layout, component and chassis settings copied from A to B.",
  "调整 A 原车的轮距与宽体": "Edit track and widebody for baseline A",
  "调整 B 对照的轮距与宽体": "Edit track and widebody for comparison B",
  "调 A 原车的轮距与宽体": "Edit track and widebody for A",
  "调 B 对照的轮距与宽体": "Edit track and widebody for B",
  "布局俯视图。车头向左，CG 标示整车质心。": " plan view. The front is to the left. CG marks the vehicle’s centre of gravity. ",
  "前后轮距": "Front and rear track",
  "左右车轮中心距": "Distance between left and right wheel centres",
  "四轮垂向载荷": "Vertical wheel loads",
  "kgf · 公斤力": "kgf · kilogram-force",
  "左前轮": "Front left",
  "右前轮": "Front right",
  "左后轮": "Rear left",
  "右后轮": "Rear right",
  "调整 A、B 共用工况 ↗": "Edit the shared operating conditions ↗",
  "恢复 A 车辆基准轴距": "Reset A to the vehicle wheelbase",
  "B 轴距重新沿用 A": "Use A’s wheelbase for B",
  "本方案轴距已恢复继承。": "The wheelbase now follows its baseline.",
  "已恢复车辆基准，可撤销。": "Vehicle baseline restored. You can undo this change.",
  "每侧": "Per side",
  "左弯": "Left turn",
  "右弯": "Right turn",
  "直线": "Straight line",
  "有车轮卸载，表内轮荷仅用于识别四轮接地边界。": " has at least one unloaded wheel. Use the table only to identify the four-wheel contact limit.",
  "上下浮动 ±": "Variation ±",
  "两方案中的误差关系": "How the errors relate between A and B",
  "数据来源记录取值依据。上下浮动量决定测试范围，填 0 可固定一项。默认浮动量均为示例假设。": "Record the source of each input. The variation sets its test range. Enter zero to hold the input fixed. Default variations are illustrative estimates.",
  "从前轴量到部件质心": "measure from the front axle to the component centre of mass",
  "从车身中线量到部件质心": "measure from the vehicle centreline to the component centre of mass",
  "从地面量到部件质心": "measure the height of the component centre of mass above the ground",
  "已测试情景中，B 数值更高": "B has the higher value in every tested case.",
  "已测试情景中，B 数值更低": "B has the lower value in every tested case.",
  "仅对选中的三项输入测试标称值、单项端点及端点组合，其余沿用当前模型。": "The three selected inputs are tested at their nominal values, individual limits and combined limits. Other inputs follow the current model.",
  "组可计算，范围仅覆盖已测试组合。": " cases evaluated. The range covers only the combinations tested.",
  "三项输入均固定或未用于所选方案，仅计算标称情景。": "All three inputs are fixed or absent from the selected layouts. Only the nominal case was evaluated.",
  "组涉及车轮卸载，制动载荷为该模型下的估计。": " cases involve wheel unloading. Braking loads in those cases are model estimates.",
  "组单项情景无解": " single-input cases could not be evaluated",
  "影响量仅覆盖可计算的端点。": "Impacts cover the endpoints the model could evaluate.",
  "组无效。": " invalid cases.",
  "前置 AWD": "Front-engine AWD"
};
  const terms={...layouts,...architecture,...sensitivity,...additional};
  const en=value=>terms[value]||value;
  const fragmentKeys = Object.keys(terms).sort((a,b)=>b.length-a.length);
  function translateParts(text) {
    if (Object.hasOwn(terms,text)) return terms[text];
    let result=text;
    for (const key of fragmentKeys) if (result.includes(key)) result=result.split(key).join(terms[key]);
    return result;
  }
  function stationText(phrase,datum) {
    if (phrase.startsWith('与')) return 'aligned with the '+datum;
    const [,direction,mm]=phrase.match(/(前|后) ([\d.,]+) mm$/);
    return mm+' mm '+(direction==='前'?'ahead of':'behind')+' the '+datum;
  }
  function torquePath(text) {
    const [,route,differential,gearset]=text.match(/^动力传递\s*(.+?)(?:。差速器质心(.+?)，齿轮组质心(.+?)。)?$/);
    let result='Torque path · '+translateParts(route);
    if (differential) result+='. The differential centre is '+stationText(differential,'rear axle')+
      '. The gearset centre is '+stationText(gearset,'differential')+'.';
    return result;
  }
  function sensitivityTip(text) {
    const rank='单独改变每项输入，按差值偏离标称值的最大幅度排序。';
    const sentences=[];
    if (text.startsWith(rank)) {
      sentences.push(en(rank));
      const recommendation=text.slice(rank.length).match(/^可先(称量|核实)(.+?)(?:，(.*?))?。/);
      if (recommendation) {
        const [,action,subject,advice]=recommendation;
        const description=subject.split('的').map(translateParts);
        sentences.push(action==='称量'?'First, weigh the '+description[0].toLowerCase()+'.':
          'First, verify the '+description[1].toLowerCase()+' of the '+description[0].toLowerCase()+'.');
        if (advice) {
          const instruction=en(advice);
          sentences.push(instruction.charAt(0).toUpperCase()+instruction.slice(1)+'.');
        }
        text=text.slice(rank.length+recommendation[0].length).trimStart();
      }
    }
    const warningStart='影响量仅覆盖可计算的端点。';
    for (const match of text.matchAll(/([^，。]+?)有 (\d+) 组单项情景无解/g)) {
      const [,label,count]=match;
      sentences.push(translateParts(label.trim())+' has '+count+' single-input '+(count==='1'?'case':'cases')+' without a solution.');
    }
    if (text.endsWith(warningStart)) sentences.push(en(warningStart));
    return sentences.join(' ');
  }
  const rules=[
    [/^动力传递\s*.+$/,match=>torquePath(match)],
    [/^([AB]) 方案(原车|对照) · (.+?)布局俯视图。车头向左，CG 标示整车质心。(.+)$/,(_,slot,side,layout,route)=>
      slot+' · '+en(side)+', '+translateParts(layout)+', plan view. The front is to the left. CG marks the vehicle’s centre of gravity. '+(route.startsWith('动力传递')?torquePath(route):route)],
    [/^(原车|对照)(.+?)(俯视|侧视)传动和质心示意$/,(_,side,layout,view)=>
      en(side)+' · '+translateParts(layout)+', '+(view==='俯视'?'plan':'side')+' view of the drivetrain and vehicle CG'],
    [/^(?:调 |调整 )([AB] (?:原车|对照))的轮距与宽体$/,(_,side)=>'Edit track and widebody settings for '+en(side)],
    [/^A、B 共用工况 · 制动 ([\d.,−+-]+) g · (左弯|右弯|直线) ([\d.,−+-]+) g$/,(_,braking,direction,lateral)=>
      'Shared A/B operating point · braking '+braking+' g · '+en(direction).toLowerCase()+' '+lateral+' g'],
    [/^(A 原车|B 对照|A 原车、B 对照)有车轮卸载，表内轮荷仅用于识别四轮接地边界。$/,(_,side)=>
      (side.includes('、')?'Both layouts have':en(side)+' has')+' at least one unloaded wheel. Use the wheel loads only to identify the four-wheel contact limit.'],
    [/^动力总成各部件高度同步 ±30 mm，受离地高度范围约束。.+$/,text=>{
      const intro='动力总成各部件高度同步 ±30 mm，受离地高度范围约束。';
      const ranges=Array.from(text.matchAll(/(原车|对照)质心高 ([\d.,+−–-]+) mm，制动前移 ([\d.,+−–-]+) kgf/g),
        ([,side,height,load])=>en(side)+' CG height is '+height+' mm, with '+load+' kgf of forward braking load transfer.');
      return [en(intro),...ranges].join(' ');
    }],
    [/^(?:单独改变每项输入，按差值偏离标称值的最大幅度排序。可先.+|.+有 \d+ 组单项情景无解.*影响量仅覆盖可计算的端点。)$/,match=>sensitivityTip(match)],
    [/^已应用标称值：A (.+?)，B (.+?)。(.+?)。$/,(_,a,b,mode)=>'Current nominal values · A '+en(a)+', B '+en(b)+'. '+en(mode)+'.'],
    [/^(A|B) 方案(原车|对照)驱动布局$/,(_,slot)=>'Drive layout for '+(slot==='A'?'baseline A':'comparison B')],
    [/^(.+)驱动布局$/,(_,s)=>en(s)+' drive layout'],
    [/^请输入 ([\d,.−+-]+) [至到] ([\d,.−+-]+) 之间的数值。$/,(_,lo,hi)=>'Enter a value between '+lo+' and '+hi+'.'],
    [/^在(A 原车|B 对照|原车|移植|对照)方案中，仅移动(.+?)的纵向位置时，x ≈ (.+?) mm 可使横摆惯量最低。该位置是其余部件的纵向质心。$/,(_,side,part,x)=>
      en(side)+': moving only the '+en(part).toLowerCase()+' lengthwise gives minimum yaw inertia at x ≈ '+x+' mm, the longitudinal CG of the other components.'],
    [/^已更新(原车|对照|A 原车|B 对照)的部件校正。$/,(_,side)=>en(side)+' component overrides updated.'],
    [/^当前工况\s*制动 ([\d,.+−-]+) g · 横向 ([\d,.+−-]+) g。占比差值单位为百分点。$/,(_,brake,lat)=>
      'Operating point: braking '+brake+' g, lateral acceleration '+lat+' g. Load-share differences are in percentage points.'],
    [/^原车整车质心 ([\d,.+−-]+)[–~～]([\d,.+−-]+) mm，当前制动向前转移 ([\d,.+−-]+)[–~～]([\d,.+−-]+) kgf。$/,(_,z1,z2,f1,f2)=>
      'Baseline CG height '+z1+'–'+z2+' mm gives '+f1+'–'+f2+' kgf of forward load transfer at the current braking level.'],
    [/^共 (\d+) 组测试，(\d+) 组可计算。范围仅覆盖已测试的输入组合。$/,(_,total,valid)=>
      valid+' of '+total+' test cases could be evaluated. The range covers only the input combinations tested.'],
    [/^调整(.+?)的估算范围，单项影响 (.+)$/,(_,input,impact)=>
      'Edit the uncertainty range for '+translateParts(input)+'. Individual effect: '+impact.replace('百分点','percentage points')],
    [/^([AB]) (.+?) · (.+?)超出模型范围。$/,(_,s,p,field)=>s+' '+en(p)+' · '+en(field)+' is outside the model limits.']
  ];
  root.GodslayerEnglish.add(terms,rules);
})(window);
