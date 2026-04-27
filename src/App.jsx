import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Trash2, Plus, Copy, Home, Sparkles, Calculator, User, MapPin } from "lucide-react";
import "./style.css";

const SERVICES = {
  LAWN: { name: "Weekly Lawn Care", category: "Grounds", type: "Recurring", description: "Weekly mow, trim, edge, and blow off hard surfaces during mowing season.", visitsPerYear: 28, sizes: { Small: 65, Medium: 85, Large: 125 } },
  LEAF: { name: "Leaf Cleanup", category: "Grounds", type: "Annual", description: "Leaf cleanup from lawn areas, beds, and hard surfaces.", defaultQty: 2, sizes: { Small: 275, Medium: 425, Large: 650 } },
  MULCH: { name: "Mulch / Bed Refresh", category: "Grounds", type: "Annual", description: "Bed cleanup, light edging, weed removal, and mulch install.", defaultQty: 1, sizes: { Small: 850, Medium: 1250, Large: 1800 } },
  GUTTER: { name: "Gutter Cleaning", category: "Exterior", type: "Annual", description: "Clean gutters and accessible downspout openings.", defaultQty: 1, sizes: { Small: 175, Medium: 250, Large: 375 } },
  PRESSURE: { name: "Pressure Washing", category: "Exterior", type: "Annual", description: "Pressure wash selected driveway, walkway, patio, or siding areas.", defaultQty: 1, sizes: { Small: 325, Medium: 525, Large: 800 } },
  FILTER: { name: "Filter Cleaning / Inspection", category: "Home Care", type: "Annual", description: "Inspect and clean applicable HVAC, washer, and dishwasher filters. Customer buys replacement filters if needed.", defaultQty: 1, sizes: { Small: 65, Medium: 95, Large: 140 } },
  HANDY: { name: "Handyman Hours", category: "Home Care", type: "Monthly", description: "Monthly handyman labor allowance for small repairs, installs, adjustments, and maintenance tasks.", sizes: { Small: 85, Medium: 95, Large: 110 } },
  HVAC: { name: "HVAC Tune-Up", category: "Systems", type: "Annual", description: "Seasonal HVAC tune-up coordinated through a subcontractor.", subcontracted: true, defaultQty: 1, sizes: { Small: 225, Medium: 275, Large: 350 } },
  PEST: { name: "Pest Control Visit", category: "Systems", type: "Annual", description: "Exterior pest control visit coordinated through a subcontractor.", subcontracted: true, defaultQty: 1, sizes: { Small: 125, Medium: 160, Large: 220 } },
  DRYER: { name: "Dryer Vent Cleaning", category: "Systems", type: "Annual", description: "Clean dryer vent line and check airflow.", defaultQty: 1, sizes: { Small: 175, Medium: 225, Large: 300 } },
  DUCT: { name: "Duct Cleaning", category: "Systems", type: "Annual", description: "Whole-home duct cleaning coordinated through a subcontractor.", subcontracted: true, defaultQty: 1, sizes: { Small: 1000, Medium: 1200, Large: 1500 } },
  SNOW: { name: "Snow Removal Per Push", category: "Seasonal", type: "Per Event", description: "Driveway and walkway snow removal per push.", sizes: { Small: 85, Medium: 125, Large: 175 } },
  CUSTOM: { name: "Custom Add-On", category: "Custom", type: "Custom", description: "Custom quoted add-on or one-time work.", defaultQty: 1, sizes: { Small: 150, Medium: 350, Large: 750 } },
};

const CONDITION = { Good: 1, Average: 1.1, Rough: 1.25, Neglected: 1.4 };
const COMPLEXITY = { Easy: 1, Normal: 1.15, Hard: 1.35, Extreme: 1.6 };
const TIER_CONFIG = {
  Essentials: { label: "Tier 1", name: "Essentials", multiplier: 1, monthlyHandymanHours: 0, description: "Core lawn and basic exterior maintenance." },
  HomeCare: { label: "Tier 2", name: "Home Care", multiplier: 1.12, monthlyHandymanHours: 2, description: "Best fit for homeowners who want regular upkeep and small repairs handled." },
  Premium: { label: "Tier 3", name: "Premium Care", multiplier: 1.22, monthlyHandymanHours: 6, description: "High-touch property care with more handyman time and stronger priority service." },
};

function money(value) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0); }
function createService(code = "LAWN") { const service = SERVICES[code]; return { id: crypto.randomUUID(), code, size: "Medium", quantity: service.defaultQty || 1, complexity: "Normal", overridePrice: "", includedInPlan: true }; }

function App() {
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [propertySize, setPropertySize] = useState("Medium");
  const [condition, setCondition] = useState("Average");
  const [services, setServices] = useState([createService("LAWN"), createService("LEAF"), createService("FILTER")]);
  const [tripBufferMonthly, setTripBufferMonthly] = useState(25);
  const [adminProfitMonthly, setAdminProfitMonthly] = useState(75);
  const [notes, setNotes] = useState("Pricing is based on current visible property condition and selected scope. Added work, hidden issues, customer-requested upgrades, dump fees, permits, or material changes may adjust final pricing.");
  const [copied, setCopied] = useState(false);

  const updateService = (id, patch) => setServices((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  const changeServiceCode = (id, code) => { const service = SERVICES[code]; updateService(id, { code, quantity: service.defaultQty || 1, overridePrice: "", complexity: "Normal" }); };
  const addService = () => setServices((current) => [...current, createService("CUSTOM")]);
  const removeService = (id) => setServices((current) => current.filter((item) => item.id !== id));

  const serviceAnnualValue = (item) => {
    const service = SERVICES[item.code];
    const base = Number(item.overridePrice) > 0 ? Number(item.overridePrice) : service.sizes[item.size];
    const qty = Math.max(Number(item.quantity || 1), 1);
    const complexity = COMPLEXITY[item.complexity] || 1;
    if (service.type === "Recurring") return base * (service.visitsPerYear || 1) * complexity;
    if (service.type === "Monthly") return base * qty * 12 * complexity;
    return base * qty * complexity;
  };

  const planMath = useMemo(() => {
    const selected = services.filter((item) => item.includedInPlan);
    const rawAnnual = selected.reduce((sum, item) => sum + serviceAnnualValue(item), 0);
    const adjustedAnnual = rawAnnual * (CONDITION[condition] || 1);
    const monthlyBase = adjustedAnnual / 12 + Number(tripBufferMonthly || 0) + Number(adminProfitMonthly || 0);
    const handymanRate = propertySize === "Small" ? 75 : propertySize === "Large" ? 95 : 85;
    return {
      rawAnnual, adjustedAnnual, monthlyBase, handymanRate,
      tiers: {
        Essentials: Math.ceil((monthlyBase * TIER_CONFIG.Essentials.multiplier) / 5) * 5,
        HomeCare: Math.ceil(((monthlyBase + TIER_CONFIG.HomeCare.monthlyHandymanHours * handymanRate) * TIER_CONFIG.HomeCare.multiplier) / 5) * 5,
        Premium: Math.ceil(((monthlyBase + TIER_CONFIG.Premium.monthlyHandymanHours * handymanRate) * TIER_CONFIG.Premium.multiplier) / 5) * 5,
      },
    };
  }, [services, condition, tripBufferMonthly, adminProfitMonthly, propertySize]);

  const quoteText = `RESTO HOME & GROUNDS MONTHLY PROPERTY CARE QUOTE\n\nCustomer: ${customer || "Customer"}\nPhone: ${phone || ""}\nAddress: ${address || "Property Address"}\nProperty Size: ${propertySize}\nCondition: ${condition}\n\nRecommended Monthly Options:\nTier 1 - Essentials: ${money(planMath.tiers.Essentials)}/month\nTier 2 - Home Care: ${money(planMath.tiers.HomeCare)}/month\nTier 3 - Premium Care: ${money(planMath.tiers.Premium)}/month\n\nSelected Scope:\n${services.filter((item) => item.includedInPlan).map((item) => `• ${SERVICES[item.code].name} (${item.size}, Qty ${item.quantity})`).join("\n")}\n\nNotes: ${notes}`;
  const copyQuote = async () => { await navigator.clipboard.writeText(quoteText); setCopied(true); setTimeout(() => setCopied(false), 1600); };

  return <div className="page"><header className="hero"><div><div className="eyebrow"><Home size={16}/> Resto Home & Grounds</div><h1>Monthly Tier Quote App</h1><p>Build property-specific monthly pricing by selecting services, job size, condition, and complexity.</p></div><button onClick={copyQuote} className="btn white"><Copy size={16}/>{copied ? "Copied" : "Copy Quote"}</button></header><main className="grid"><section className="left"><div className="card"><h2><User size={20}/> Customer + Property</h2><div className="formgrid"><Field label="Customer Name"><input value={customer} onChange={(e)=>setCustomer(e.target.value)} placeholder="John Smith"/></Field><Field label="Phone"><input value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="717-000-0000"/></Field><Field label="Property Address"><div className="inputIcon"><MapPin size={16}/><input value={address} onChange={(e)=>setAddress(e.target.value)} placeholder="123 Main St"/></div></Field><Field label="Overall Property Size"><select value={propertySize} onChange={(e)=>setPropertySize(e.target.value)}><option>Small</option><option>Medium</option><option>Large</option></select></Field><Field label="Current Condition"><select value={condition} onChange={(e)=>setCondition(e.target.value)}>{Object.entries(CONDITION).map(([k,v])=><option key={k} value={k}>{k} × {v}</option>)}</select></Field></div></div><div className="sectionTitle"><div><h2><Calculator size={20}/> Service Builder</h2><p>Choose the work, size it, and the app builds monthly tiers.</p></div><button onClick={addService} className="btn"><Plus size={16}/> Add</button></div>{services.map((item,index)=>{const s=SERVICES[item.code];return <div className="card" key={item.id}><div className="serviceHead"><div><h3>Service {index+1}</h3><div className="badges"><span>{s.category}</span><span>{s.type}</span>{s.subcontracted && <span>Sub</span>}</div><p>{s.description}</p></div>{services.length>1 && <button onClick={()=>removeService(item.id)} className="iconbtn"><Trash2 size={16}/></button>}</div><div className="formgrid four"><Field label="Service"><select value={item.code} onChange={(e)=>changeServiceCode(item.id,e.target.value)}>{Object.entries(SERVICES).map(([code,service])=><option key={code} value={code}>{code} — {service.name}</option>)}</select></Field><Field label="Job Size"><select value={item.size} onChange={(e)=>updateService(item.id,{size:e.target.value})}>{Object.entries(s.sizes).map(([size,price])=><option key={size} value={size}>{size} — {money(price)}</option>)}</select></Field><Field label="Complexity"><select value={item.complexity} onChange={(e)=>updateService(item.id,{complexity:e.target.value})}>{Object.entries(COMPLEXITY).map(([level,m])=><option key={level} value={level}>{level} × {m}</option>)}</select></Field><Field label="Qty / Visits"><input type="number" value={item.quantity} onChange={(e)=>updateService(item.id,{quantity:e.target.value})}/></Field><Field label="Override Price"><input type="number" value={item.overridePrice} onChange={(e)=>updateService(item.id,{overridePrice:e.target.value})} placeholder={money(s.sizes[item.size])}/></Field><div className="annual"><span>Annual Plan Value</span><strong>{money(serviceAnnualValue(item))}</strong></div></div></div>})}<div className="card"><h2>Pricing Controls</h2><div className="formgrid"><Field label="Monthly Trip Buffer"><input type="number" value={tripBufferMonthly} onChange={(e)=>setTripBufferMonthly(e.target.value)}/></Field><Field label="Monthly Admin / Profit Buffer"><input type="number" value={adminProfitMonthly} onChange={(e)=>setAdminProfitMonthly(e.target.value)}/></Field></div><Field label="Customer Notes"><textarea value={notes} onChange={(e)=>setNotes(e.target.value)}/></Field></div></section><aside className="right"><div className="card sticky"><div className="eyebrow dark"><Sparkles size={16}/> Recommended Pricing</div><h2>Monthly Tiers</h2>{Object.entries(TIER_CONFIG).map(([key,tier])=><div className={key==="HomeCare"?"tier featured":"tier"} key={key}><div><small>{tier.label}</small><h3>{tier.name}</h3><p>{tier.description}</p><span>Includes {tier.monthlyHandymanHours} handyman hrs/month</span></div><strong>{money(planMath.tiers[key])}<em>/mo</em></strong></div>)}<div className="math"><p><span>Raw annual value</span><b>{money(planMath.rawAnnual)}</b></p><p><span>Adjusted annual value</span><b>{money(planMath.adjustedAnnual)}</b></p><p><span>Base monthly</span><b>{money(planMath.monthlyBase)}</b></p><p><span>Handyman rate</span><b>{money(planMath.handymanRate)}/hr</b></p></div><button onClick={copyQuote} className="btn full"><Copy size={16}/>{copied ? "Copied Quote" : "Copy Quote"}</button></div></aside></main></div>;
}

function Field({label, children}) { return <label className="field"><span>{label}</span>{children}</label>; }

createRoot(document.getElementById("root")).render(<App />);
