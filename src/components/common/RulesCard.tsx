import React, {useEffect, useState} from "react";
import {Box, Button, Paper, Skeleton, Switch, TextField, Typography} from "@mui/material";
import {Rule} from "../../types/Rule.ts";
import {fonts} from "../../theme.ts";

type RulesCardProps = {
  title: string
  description: string
  rules?: Rule[]
  isLoading: boolean
  isSaving: boolean
  onSave: (rules: Rule[]) => void
}

/**
 * Una lista de reglas que se prenden, se configuran y se guardan juntas.
 *
 * La comparten linteo y formato: eran dos componentes iguales salvo el título y de dónde salen los
 * datos, y cada cambio de diseño había que hacerlo dos veces.
 */
export const RulesCard = ({title, description, rules: saved, isLoading, isSaving, onSave}: RulesCardProps) => {
  const [rules, setRules] = useState<Rule[]>([])

  useEffect(() => {
    setRules(saved ?? [])
  }, [saved])

  // Como en el editor: Guardar solo se puede tocar si hay algo distinto de lo guardado
  const unsavedChanges = JSON.stringify(rules) !== JSON.stringify(saved ?? [])
  const active = rules.filter(r => r.isActive).length

  const update = (rule: Rule, changes: Partial<Rule>) =>
      setRules(rules.map(r => r.name === rule.name ? {...r, ...changes} : r))

  const handleNumberChange = (rule: Rule) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(event.target.value, 10)
    update(rule, {value: isNaN(value) ? 0 : value})
  }

  return (
      <Paper variant="outlined" sx={{p: {xs: 2, sm: 3}, display: 'flex', flexDirection: 'column', gap: 2}}>
        <Box display="flex" alignItems="baseline" justifyContent="space-between" gap={2}>
          <Typography variant="h6" component="h2" fontWeight={600}>{title}</Typography>
          {!isLoading && (
            <Typography variant="body2" color="text.secondary" sx={{flexShrink: 0}}>
              {active} de {rules.length} activas
            </Typography>
          )}
        </Box>
        <Typography variant="body2" color="text.secondary" mt={-1.5}>{description}</Typography>

        <Box component="ul" sx={{listStyle: 'none', m: 0, p: 0}}>
          {isLoading
            ? [0, 1, 2].map(i => <Skeleton key={i} height={52}/>)
            : rules.map(rule => (
              <Box component="li" key={rule.name} sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                minHeight: 56,
                borderTop: '1px solid',
                borderColor: 'divider',
              }}>
                <Switch checked={rule.isActive} onChange={() => update(rule, {isActive: !rule.isActive})}
                        inputProps={{'aria-label': rule.name}}/>
                <Typography flex={1} color={rule.isActive ? 'text.primary' : 'text.secondary'}>
                  {rule.name}
                </Typography>
                {/* El valor solo cuenta si la regla está activa: apagada, se ve pero no se edita */}
                {(typeof rule.value === 'number' || typeof rule.value === 'string') && (
                  <TextField
                      size="small"
                      type={typeof rule.value === 'number' ? 'number' : 'text'}
                      value={rule.value}
                      disabled={!rule.isActive}
                      onChange={typeof rule.value === 'number'
                          ? handleNumberChange(rule)
                          : e => update(rule, {value: e.target.value})}
                      inputProps={{'aria-label': `Valor de ${rule.name}`}}
                      sx={{width: 150, '& input': {fontFamily: fonts.mono, fontSize: 14}}}
                  />
                )}
              </Box>
            ))}
        </Box>

        <Box display="flex" justifyContent="flex-end">
          <Button variant="contained" disabled={isLoading || isSaving || !unsavedChanges} onClick={() => onSave(rules)}>
            {isSaving ? "Guardando…" : unsavedChanges ? "Guardar" : "Guardado"}
          </Button>
        </Box>
      </Paper>
  )
}
