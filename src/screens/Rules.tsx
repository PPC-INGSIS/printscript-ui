import {withNavbar} from "../components/navbar/withNavbar.tsx";
import {Box, Typography} from "@mui/material";
import LintingRulesList from "../components/linting-rules/LintingRulesList.tsx";
import FormattingRulesList from "../components/formatting-rules/FormattingRulesList.tsx";

const RulesScreen = () => {
    return (
        <Box display="flex" flexDirection="column" gap={3}>
            <Box>
                <Typography variant="h4" component="h1" fontWeight={600}>Reglas</Typography>
                <Typography color="text.secondary" mt={0.5}>
                    Valen para todos tus snippets.
                </Typography>
            </Box>
            {/* Lado a lado en pantallas anchas: son dos cosas independientes y se guardan por separado */}
            <Box sx={{display: 'grid', gridTemplateColumns: {xs: '1fr', md: '1fr 1fr'}, gap: 3, alignItems: 'start'}}>
                <LintingRulesList/>
                <FormattingRulesList/>
            </Box>
        </Box>
    )
}

export default withNavbar(RulesScreen);
